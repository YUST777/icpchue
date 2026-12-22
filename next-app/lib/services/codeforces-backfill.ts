import { query, withTransaction } from '@/lib/db/db';

export type BackfillUrlType = 'contest' | 'group' | 'gym';

export interface IncomingBackfillSubmission {
    id: number | string;
    problemIndex?: string;
    verdict?: string;
    timeConsumedMillis?: number;
    memoryConsumedBytes?: number;
    language?: string;
    details?: string | null;
    creationTimeSeconds?: number;
    submittedAt?: string | Date | null;
    sourceCode?: string | null;
}

export interface BackfillBatch {
    contestId: string | number;
    sheetId?: string | null;
    urlType?: BackfillUrlType | string;
    groupId?: string | null;
    submissions?: IncomingBackfillSubmission[];
    /** Kept for compatibility with extension versions that sent ACs separately. */
    accepted?: IncomingBackfillSubmission[];
    /** Public API sync must never fall back to private/group mappings. */
    allowGroup?: boolean;
    /** Only server-fetched data may award an Accepted progress state. */
    allowUnverifiedAccepted?: boolean;
}

interface CurriculumMapping {
    sheetId: string;
    sheetContestId: string;
    canonicalContestId: string;
    problemIndex: string;
    /** The letter on our sheet. */
    letter: string;
    problemId: string;
    urlType: BackfillUrlType;
    groupId: string | null;
}

export interface CurriculumIndex {
    exact: Map<string, CurriculumMapping[]>;
    byContestAndProblem: Map<string, CurriculumMapping[]>;
    bySheetContestAndProblem: Map<string, CurriculumMapping[]>;
    groupTargets: Set<string>;
}

interface NormalizedSubmission {
    cfId: number;
    contestId: string;
    problemIndex: string;
    verdict: string;
    timeMs: number;
    memoryKb: number;
    language: string;
    sourceCode: string | null;
    details: string | null;
    submittedAt: Date | null;
    mappings: CurriculumMapping[];
}

const FINAL_VERDICTS: Record<string, string> = {
    OK: 'Accepted',
    ACCEPTED: 'Accepted',
    WRONG_ANSWER: 'Wrong Answer',
    'WRONG ANSWER': 'Wrong Answer',
    TIME_LIMIT_EXCEEDED: 'Time Limit Exceeded',
    'TIME LIMIT EXCEEDED': 'Time Limit Exceeded',
    MEMORY_LIMIT_EXCEEDED: 'Memory Limit Exceeded',
    'MEMORY LIMIT EXCEEDED': 'Memory Limit Exceeded',
    RUNTIME_ERROR: 'Runtime Error',
    'RUNTIME ERROR': 'Runtime Error',
    COMPILATION_ERROR: 'Compilation Error',
    'COMPILATION ERROR': 'Compilation Error',
    PRESENTATION_ERROR: 'Presentation Error',
    'PRESENTATION ERROR': 'Presentation Error',
    IDLENESS_LIMIT_EXCEEDED: 'Idleness Limit Exceeded',
    'IDLENESS LIMIT EXCEEDED': 'Idleness Limit Exceeded',
    CHALLENGED: 'Challenged',
    SKIPPED: 'Skipped',
    // Codeforces' easter-egg AC text and IOI-style full score both count as solved.
    'HAPPY NEW YEAR!': 'Accepted',
    PARTIAL: 'Partial',
    HACKED: 'Hacked',
    FAILED: 'Failed',
    CRASHED: 'Crashed',
    REJECTED: 'Rejected',
    SECURITY_VIOLATED: 'Security Violated',
    INPUT_PREPARATION_CRASHED: 'Input Preparation Crashed',
};

/** Verdicts that are still being judged; storing them creates false attempts. */
function isPendingVerdict(raw: unknown) {
    const v = String(raw || '').trim().toUpperCase();
    return !v || v === 'TESTING' || v.startsWith('RUNNING') || v.startsWith('IN QUEUE') ||
        v.startsWith('WAITING') || v.startsWith('PENDING') || v.startsWith('JUDGING') || v === 'SUBMITTED';
}

function normalizeUrlType(value: unknown): BackfillUrlType {
    return value === 'group' || value === 'gym' ? value : 'contest';
}

function normalizeGroupId(value: unknown): string | null {
    const group = String(value || '').trim();
    return group || null;
}

function normalizeContestId(value: unknown): string | null {
    const contest = String(value || '').trim();
    return contest || null;
}

function normalizeProblemIndex(value: unknown): string | null {
    const index = String(value || '').trim().toUpperCase();
    return /^[A-Z][A-Z0-9]{0,9}$/.test(index) ? index : null;
}

function targetKey(urlType: BackfillUrlType, groupId: string | null, contestId: string, index: string) {
    return `${urlType}|${groupId || ''}|${contestId}|${index}`;
}

function contestProblemKey(contestId: string, index: string) {
    return `${contestId}|${index}`;
}

function sheetContestProblemKey(sheetId: string, contestId: string, index: string) {
    return `${sheetId}|${contestId}|${index}`;
}

/**
 * Extract the real contest identity from a problem URL. Curriculum sheet
 * metadata has historically contained stale/placeholder contest IDs, while
 * the problem URL still points at the real contest. The URL is authoritative.
 */
export function parseCodeforcesUrl(url: unknown): { contestId: string; urlType: BackfillUrlType; groupId: string | null; problemIndex?: string } | null {
    const raw = String(url || '').trim();
    if (!raw) return null;

    // Only actual Codeforces links are eligible. Numeric paths on VJudge (or
    // another judge) must never be mistaken for a Codeforces contest.
    let parsed: URL;
    try {
        parsed = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, '')}`);
    } catch {
        return null;
    }
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (hostname !== 'codeforces.com') return null;
    const path = parsed.pathname;

    let match = path.match(/\/group\/([^/]+)\/contest\/(\d+)/i);
    if (match) return { contestId: match[2], urlType: 'group', groupId: match[1] };

    match = path.match(/\/(gym|contest)\/(\d+)(?:\/problem\/([A-Za-z][A-Za-z0-9]*))?/i);
    if (match) return { contestId: match[2], urlType: match[1].toLowerCase() as BackfillUrlType, groupId: null, problemIndex: match[3]?.toUpperCase() };

    // Some links use /problemset/problem/<contest>/<letter>.
    match = path.match(/\/problemset\/problem\/(\d+)\/([A-Za-z][A-Za-z0-9]?)/i);
    if (match) return { contestId: match[1], urlType: 'contest', groupId: null, problemIndex: match[2].toUpperCase() };

    return null;
}

function deriveMapping(row: any): CurriculumMapping | null {
    const sheetContestId = normalizeContestId(row.sheet_contest_id);
    const problemContestId = normalizeContestId(row.problem_contest_id);
    const problemUrl = String(row.codeforces_url || '').trim();
    const fromProblemUrl = parseCodeforcesUrl(problemUrl);
    // A non-empty problem URL from another judge is authoritative and must
    // not inherit the sheet's numeric contest_id.
    if (problemUrl && !fromProblemUrl) return null;
    const fromUrl = fromProblemUrl || parseCodeforcesUrl(row.contest_url);
    if (!fromUrl) return null;
    const canonicalContestId = fromUrl.contestId || problemContestId || sheetContestId;
    const letter = normalizeProblemIndex(row.problem_letter);
    if (!canonicalContestId || !letter || !row.sheet_id) return null;
    // Problem D of a mixed sheet can be 216B on Codeforces: match submissions by B, save progress as D.
    const problemIndex = fromUrl.problemIndex || letter;

    const urlType = fromUrl.urlType;
    const groupId = fromUrl.groupId || normalizeGroupId(row.sheet_group_id);

    return {
        sheetId: String(row.sheet_id),
        sheetContestId: sheetContestId || canonicalContestId,
        canonicalContestId,
        problemIndex,
        letter,
        problemId: `${sheetContestId || canonicalContestId}:${letter}`,
        urlType,
        groupId,
    };
}

// The curriculum changes rarely and this query reads every problem (about 650 rows), yet it ran on
// every sync. Keep the rows in this process for ten minutes.
let curriculumRows: { at: number; rows: Record<string, unknown>[] } | null = null;
const CURRICULUM_ROWS_TTL_MS = 10 * 60 * 1000;

export async function loadCurriculumIndex(): Promise<CurriculumIndex> {
    const result = (curriculumRows && Date.now() - curriculumRows.at < CURRICULUM_ROWS_TTL_MS)
        ? { rows: curriculumRows.rows }
        : await query(`
        SELECT
            s.id AS sheet_id,
            s.contest_id AS sheet_contest_id,
            s.contest_url,
            s.group_id AS sheet_group_id,
            p.problem_letter,
            p.contest_id AS problem_contest_id,
            p.codeforces_url
        FROM curriculum_sheets s
        JOIN curriculum_problems p ON p.sheet_id = s.id
        WHERE p.problem_letter IS NOT NULL
    `);
    if (!curriculumRows || Date.now() - curriculumRows.at >= CURRICULUM_ROWS_TTL_MS) {
        curriculumRows = { at: Date.now(), rows: result.rows as Record<string, unknown>[] };
    }

    const index: CurriculumIndex = {
        exact: new Map(),
        byContestAndProblem: new Map(),
        bySheetContestAndProblem: new Map(),
        groupTargets: new Set(),
    };

    for (const row of result.rows) {
        const mapping = deriveMapping(row);
        if (!mapping) continue;

        const exact = targetKey(mapping.urlType, mapping.groupId, mapping.canonicalContestId, mapping.problemIndex);
        const byContest = contestProblemKey(mapping.canonicalContestId, mapping.problemIndex);
        const add = (map: Map<string, CurriculumMapping[]>, key: string) => {
            const existing = map.get(key);
            if (existing) existing.push(mapping);
            else map.set(key, [mapping]);
        };
        add(index.exact, exact);
        add(index.byContestAndProblem, byContest);
        add(index.bySheetContestAndProblem, sheetContestProblemKey(mapping.sheetId, mapping.sheetContestId, mapping.letter));
        if (mapping.urlType === 'group') {
            index.groupTargets.add(targetKey(mapping.urlType, mapping.groupId, mapping.canonicalContestId, mapping.problemIndex));
        }
    }

    return index;
}

function isAccepted(verdict: string) {
    const normalized = verdict.trim().toUpperCase();
    return normalized === 'OK' || normalized === 'ACCEPTED' || normalized === 'AC';
}

export function normalizeVerdict(verdict?: string) {
    const raw = String(verdict || '').trim();
    if (!raw) return 'Unknown';
    const upper = raw.toUpperCase();
    const exact = FINAL_VERDICTS[upper];
    if (exact) return exact;
    if (upper.startsWith('HAPPY NEW YEAR') || upper.startsWith('PERFECT RESULT')) return 'Accepted';
    if (upper.startsWith('PARTIAL RESULT')) return 'Partial';

    // Codeforces' HTML status table includes the failed test in the verdict
    // text (for example, "Wrong answer on test 1"). Store a stable verdict in
    // the database so tries/mentor filters do not split one verdict into many
    // labels. The live sync UI can still show the detailed original text.
    const prefix = Object.entries(FINAL_VERDICTS).find(([key]) =>
        upper.startsWith(`${key} ON TEST`) || upper.startsWith(`${key} ON PRETEST`)
    );
    return prefix?.[1] || raw;
}

function parseSubmittedAt(raw: IncomingBackfillSubmission): Date | null {
    if (raw.creationTimeSeconds && Number.isFinite(Number(raw.creationTimeSeconds))) {
        const seconds = Number(raw.creationTimeSeconds);
        if (seconds > 0 && seconds < 4102444800) return new Date(seconds * 1000);
    }
    if (raw.submittedAt) {
        const date = new Date(raw.submittedAt);
        if (!Number.isNaN(date.getTime())) return date;
    }
    return null;
}

/**
 * True when the curriculum itself says this problem lives in a private
 * Codeforces group or a gym, i.e. the public API cannot verify it. Decided
 * from the database, never from the client's urlType.
 */
export function isPrivateCurriculumProblem(
    index: CurriculumIndex,
    contestId: string,
    problemIndex: string,
    groupId?: string | null,
): boolean {
    const idx = normalizeProblemIndex(problemIndex);
    const contest = normalizeContestId(contestId);
    if (!idx || !contest) return false;
    if (index.exact.has(targetKey('gym', null, contest, idx))) return true;
    const group = normalizeGroupId(groupId);
    return Boolean(group && index.exact.has(targetKey('group', group, contest, idx)));
}

/** Where a solve of this Codeforces problem is saved: every sheet that has it, or the problem itself when none does. */
export async function progressTargets(contestId: string, problemIndex: string, sheetId: string | null): Promise<{ problemId: string; sheetId: string | null }[]> {
    const found = (await loadCurriculumIndex()).byContestAndProblem.get(contestProblemKey(contestId, problemIndex));
    return found?.length
        ? found.map(({ problemId, sheetId }) => ({ problemId, sheetId }))
        : [{ problemId: `${contestId}:${problemIndex}`, sheetId }];
}

function resolveMappings(
    index: CurriculumIndex,
    batch: BackfillBatch,
    contestId: string,
    problemIndex: string,
): { mappings: CurriculumMapping[]; exact: boolean } {
    const urlType = normalizeUrlType(batch.urlType);
    const groupId = normalizeGroupId(batch.groupId);
    const exact = index.exact.get(targetKey(urlType, groupId, contestId, problemIndex))
        ?.filter(mapping => !batch.sheetId || mapping.sheetId === String(batch.sheetId))
        .filter(mapping => batch.allowGroup !== false || mapping.urlType !== 'group');
    if (exact?.length) return { mappings: exact, exact: true };

    const sheetAliases = batch.sheetId
        ? index.bySheetContestAndProblem.get(sheetContestProblemKey(String(batch.sheetId), contestId, problemIndex))
        : undefined;
    if (sheetAliases?.length) {
        return { mappings: sheetAliases.filter(mapping => batch.allowGroup !== false || mapping.urlType !== 'group'), exact: false };
    }

    // Legacy payloads used the sheet-level contest ID. Resolve that alias, but
    // never let a public sync accidentally import a private group problem.
    const aliases = index.byContestAndProblem.get(contestProblemKey(contestId, problemIndex)) || [];
    const filtered = aliases.filter(mapping => batch.allowGroup !== false || mapping.urlType !== 'group');
    const inSheet = batch.sheetId ? filtered.filter(mapping => mapping.sheetId === String(batch.sheetId)) : filtered;
    // A problem moved/shared between sheets must still resolve.
    return { mappings: inSheet.length ? inSheet : filtered, exact: false };
}

export interface BackfillResult {
    acceptedProblems: number;
    attemptedProblems: number;
    matchingSubmissions: number;
    newlyInserted: number;
    newlySolved: number;
    skipped: number;
}

/**
 * Idempotently apply one or more browser/API batches. All writes happen in a
 * transaction and progress references the local submissions.id returned by
 * Postgres (never the external Codeforces submission ID).
 */
export async function applyBackfillBatches(
    userId: number | string,
    cfHandle: string | null,
    batches: BackfillBatch[],
    index?: CurriculumIndex,
): Promise<BackfillResult> {
    const curriculum = index || await loadCurriculumIndex();
    const byCfId = new Map<number, NormalizedSubmission>();
    let skipped = 0;

    for (const batch of batches) {
        const contestId = normalizeContestId(batch.contestId);
        if (!contestId) { skipped++; continue; }
        const incoming = [
            ...(Array.isArray(batch.submissions) ? batch.submissions : []),
            // Older extension versions omitted verdict on the separate AC
            // list; that list is authoritative by definition.
            ...(Array.isArray(batch.accepted)
                ? batch.accepted.map(submission => ({ ...submission, verdict: submission.verdict || 'Accepted' }))
                : []),
        ];

        for (const raw of incoming) {
            const cfId = Number(raw?.id);
            const problemIndex = normalizeProblemIndex(raw?.problemIndex);
            if (!Number.isSafeInteger(cfId) || cfId <= 0 || !problemIndex) { skipped++; continue; }
            if (isPendingVerdict(raw.verdict)) { skipped++; continue; }

            const { mappings, exact } = resolveMappings(curriculum, batch, contestId, problemIndex);
            if (mappings.length === 0) { skipped++; continue; }

            const rawVerdict = normalizeVerdict(raw.verdict);
            // Server API data (allowGroup === false) is authoritative. Browser
            // data may award SOLVED only for problems the curriculum places in
            // a private group or gym (the public API cannot see those), only
            // on an exact curriculum match, and only for a linked handle.
            // Public-contest ACs from the browser stay "Unverified" until the
            // server API confirms them.
            const browserPrivateAc = batch.allowUnverifiedAccepted === true && exact &&
                mappings.every(mapping => mapping.urlType === 'group' || mapping.urlType === 'gym');
            const acceptedIsTrusted = isAccepted(rawVerdict) && (batch.allowGroup === false || browserPrivateAc);
            const normalized: NormalizedSubmission = {
                cfId,
                contestId,
                problemIndex,
                verdict: acceptedIsTrusted ? rawVerdict : (isAccepted(rawVerdict) ? 'Unverified Accepted' : rawVerdict),
                timeMs: Math.max(0, Math.min(2147483647, Number(raw.timeConsumedMillis) || 0)),
                memoryKb: Math.max(0, Math.min(2147483647, Math.round((Number(raw.memoryConsumedBytes) || 0) / 1024))),
                language: String(raw.language || 'C++').slice(0, 100),
                sourceCode: typeof raw.sourceCode === 'string' && raw.sourceCode.length <= 64 * 1024
                    ? raw.sourceCode
                    : null,
                details: rawVerdict !== String(raw.verdict || '').trim() ? String(raw.verdict || '').trim().slice(0, 500) : null,
                submittedAt: parseSubmittedAt(raw),
                mappings,
            };

            const previous = byCfId.get(cfId);
            // Keep the most useful record if old extension pages repeat an ID.
            if (!previous ||
                (previous.verdict === 'Unknown' && normalized.verdict !== 'Unknown') ||
                (isAccepted(normalized.verdict) && !isAccepted(previous.verdict))) {
                byCfId.set(cfId, normalized);
            }
        }
    }

    const records = Array.from(byCfId.values());
    if (records.length === 0) return { acceptedProblems: 0, attemptedProblems: 0, matchingSubmissions: 0, newlyInserted: 0, newlySolved: 0, skipped };

    return withTransaction(async (client) => {
        const localIds = new Map<number, number>();
        let newlyInserted = 0;
        // 4,000 rows stays below Postgres' 65,535-parameter limit (15 values)
        // while minimizing statement-level solve-stat recalculations.
        const chunkSize = 4000;

        for (let start = 0; start < records.length; start += chunkSize) {
            const chunk = records.slice(start, start + chunkSize);
            const values: unknown[] = [];
            const placeholders: string[] = [];

            chunk.forEach((record, offset) => {
                const p = offset * 15;
                // Codeforces' group HTML sometimes omits an absolute time;
                // keep that value NULL until a later API/extension run supplies
                // it rather than inventing a misleading current timestamp.
                placeholders.push(`($${p + 1}, 'codeforces', $${p + 2}, $${p + 3}, $${p + 4}, $${p + 5}, $${p + 6}, $${p + 7}, $${p + 8}, $${p + 9}, $${p + 10}, $${p + 11}, $${p + 12}, $${p + 13}, $${p + 14}, $${p + 15})`);
                const primaryMapping = record.mappings[0];
                values.push(
                    userId,
                    record.cfId,
                    // Store the contest ID from the curriculum mapping. This
                    // repairs stale sheet-level IDs and lets mentor/tries
                    // queries join the canonical problem identity.
                    primaryMapping.canonicalContestId,
                    record.problemIndex,
                    primaryMapping.sheetId,
                    record.verdict,
                    record.timeMs,
                    record.memoryKb,
                    record.language,
                    record.sourceCode,
                    cfHandle,
                    primaryMapping.urlType,
                    primaryMapping.groupId,
                    record.submittedAt,
                    record.details,
                );
            });

            const result = await client.query(`
                INSERT INTO submissions (
                    user_id, source, cf_submission_id, contest_id, problem_index, sheet_id,
                    verdict, time_ms, memory_kb, language, source_code, cf_handle, url_type, group_id,
                    submitted_at, details
                ) VALUES ${placeholders.join(', ')}
                ON CONFLICT (cf_submission_id) DO UPDATE SET
                    -- Never downgrade a verified AC when a later browser scan
                    -- re-reads the same submission as "Unverified Accepted".
                    verdict = CASE
                        WHEN submissions.verdict = 'Accepted' AND EXCLUDED.verdict = 'Unverified Accepted'
                        THEN submissions.verdict ELSE EXCLUDED.verdict END,
                    time_ms = EXCLUDED.time_ms,
                    memory_kb = EXCLUDED.memory_kb,
                    language = EXCLUDED.language,
                    source_code = COALESCE(EXCLUDED.source_code, submissions.source_code),
                    cf_handle = COALESCE(EXCLUDED.cf_handle, submissions.cf_handle),
                    submitted_at = COALESCE(EXCLUDED.submitted_at, submissions.submitted_at),
                    details = COALESCE(EXCLUDED.details, submissions.details)
                WHERE submissions.user_id = EXCLUDED.user_id
                  AND (
                    (submissions.verdict IS DISTINCT FROM EXCLUDED.verdict
                        AND NOT (submissions.verdict = 'Accepted' AND EXCLUDED.verdict = 'Unverified Accepted')) OR
                    submissions.time_ms IS DISTINCT FROM EXCLUDED.time_ms OR
                    submissions.memory_kb IS DISTINCT FROM EXCLUDED.memory_kb OR
                    submissions.language IS DISTINCT FROM EXCLUDED.language OR
                    (EXCLUDED.source_code IS NOT NULL AND submissions.source_code IS DISTINCT FROM EXCLUDED.source_code) OR
                    (EXCLUDED.cf_handle IS NOT NULL AND submissions.cf_handle IS DISTINCT FROM EXCLUDED.cf_handle) OR
                    (EXCLUDED.submitted_at IS NOT NULL AND submissions.submitted_at IS DISTINCT FROM EXCLUDED.submitted_at)
                  )
                RETURNING id, cf_submission_id, (xmax = 0) AS inserted
            `, values);

            for (const row of result.rows) {
                localIds.set(Number(row.cf_submission_id), Number(row.id));
                if (row.inserted) newlyInserted++;
            }

            // RETURNING is empty when the idempotent conflict WHERE clause
            // decides no update is needed. Read those existing local IDs so
            // progress can still be reconciled on every run.
            const missingIds = chunk.map(record => record.cfId).filter(cfId => !localIds.has(cfId));
            if (missingIds.length) {
                const existing = await client.query(
                    `SELECT id, cf_submission_id FROM submissions WHERE user_id = $1 AND cf_submission_id = ANY($2::bigint[])`,
                    [userId, missingIds]
                );
                for (const row of existing.rows) localIds.set(Number(row.cf_submission_id), Number(row.id));
            }
        }

        // A conflicting row owned by another user is intentionally ignored.
        // Never create progress for a submission we could not safely own.
        const usableRecords = records.filter(record => localIds.has(record.cfId));
        const progressByKey = new Map<string, {
            userId: number | string;
            problemId: string;
            sheetId: string;
            status: 'SOLVED' | 'ATTEMPTED';
            submissionId: number;
            solvedAt: Date | null;
            accepted: boolean;
            submittedAt: Date | null;
        }>();

        for (const record of usableRecords) {
            const accepted = isAccepted(record.verdict);
            for (const mapping of record.mappings) {
                // user_progress is unique by (user_id, problem_id). A few
                // legacy sheets point at the same contest/problem, so dedupe
                // by the canonical tracking ID rather than sheet ID.
                const key = mapping.problemId;
                const candidate = {
                    userId,
                    problemId: mapping.problemId,
                    sheetId: mapping.sheetId,
                    status: accepted ? 'SOLVED' as const : 'ATTEMPTED' as const,
                    submissionId: localIds.get(record.cfId)!,
                    solvedAt: accepted ? (record.submittedAt || new Date()) : null,
                    accepted,
                    submittedAt: record.submittedAt,
                };
                const previous = progressByKey.get(key);
                if (!previous || (accepted && !previous.accepted) ||
                    (accepted === previous.accepted && compareDates(record.submittedAt, previous.submittedAt, accepted))) {
                    progressByKey.set(key, candidate);
                }
            }
        }

        const progressRows = Array.from(progressByKey.values());
        const prior = new Map<string, string>();
        if (progressRows.length) {
            // The curriculum is small (currently ~150 problems), so fetching
            // this user's progress once is cheaper and safer than constructing
            // a dynamic composite-key predicate (and handles NULL sheet IDs).
            const existing = await client.query(
                `SELECT sheet_id, problem_id, status FROM user_progress WHERE user_id = $1 FOR UPDATE`,
                [userId]
            );
            for (const row of existing.rows) prior.set(String(row.problem_id), row.status);
        }

        let newlySolved = 0;
        for (let start = 0; start < progressRows.length; start += chunkSize) {
            const chunk = progressRows.slice(start, start + chunkSize);
            const values: unknown[] = [];
            const placeholders: string[] = [];
            chunk.forEach((row, offset) => {
                const p = offset * 6;
                placeholders.push(`($${p + 1}, $${p + 2}, $${p + 3}, $${p + 4}, $${p + 5}, $${p + 6})`);
                values.push(row.userId, row.problemId, row.sheetId, row.status, row.submissionId, row.solvedAt);
                if (row.accepted && prior.get(row.problemId) !== 'SOLVED') newlySolved++;
            });

            await client.query(`
                INSERT INTO user_progress (user_id, problem_id, sheet_id, status, submission_id, solved_at)
                VALUES ${placeholders.join(', ')}
                ON CONFLICT (user_id, problem_id) DO UPDATE SET
                    status = CASE WHEN user_progress.status = 'SOLVED' THEN 'SOLVED' ELSE EXCLUDED.status END,
                    sheet_id = COALESCE(user_progress.sheet_id, EXCLUDED.sheet_id),
                    submission_id = CASE WHEN user_progress.status = 'SOLVED' THEN user_progress.submission_id ELSE EXCLUDED.submission_id END,
                    solved_at = CASE
                        WHEN user_progress.status = 'SOLVED' THEN user_progress.solved_at
                        WHEN EXCLUDED.status = 'SOLVED' THEN EXCLUDED.solved_at
                        ELSE user_progress.solved_at
                    END
            `, values);
        }

        return {
            acceptedProblems: progressRows.filter(row => row.accepted).length,
            attemptedProblems: progressRows.filter(row => !row.accepted).length,
            matchingSubmissions: records.length,
            newlyInserted,
            newlySolved,
            skipped,
        };
    });
}

function compareDates(a: Date | null, b: Date | null, accepted: boolean) {
    if (!a || !b) return accepted ? Boolean(a && !b) : Boolean(a);
    return accepted ? a.getTime() < b.getTime() : a.getTime() > b.getTime();
}
