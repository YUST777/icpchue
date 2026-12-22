import { randomUUID } from 'node:crypto';

interface Line { text: string }
interface Reply { code: number; didExecute: boolean; truncated?: boolean; stdout?: Line[]; buildResult?: { code: number; stderr?: Line[] } }
interface Test { input: string; output: string }

const URL = 'https://godbolt.org/api/compiler/g132/compile';
/** The service stops everything after 20 s, so no new test starts after this. */
const LAST_START_MS = 9_000;
const text = (lines?: Line[]) => (lines ?? []).map((l) => l.text.replace(/\u001b\[[0-9;]*[A-Za-z]/g, '')).join('\n');

/**
 * Put before the member's code: it runs their `main` once per test, each in its own process with its own limits. The
 * service limits requests, so all tests have to fit in one. No header is included, because names like `link` would
 * clash with the member's, and `#line` keeps their line numbers.
 */
const harness = (seconds: number, megabytes: number) => `extern "C" {
int jb_fork() __asm__("fork"); long jb_read(int, void*, unsigned long) __asm__("read"); long jb_write(int, const void*, unsigned long) __asm__("write");
long jb_seek(int, long, int) __asm__("lseek"); int jb_dup2(int, int) __asm__("dup2"); int jb_wait4(int, int*, int, long*) __asm__("wait4"); int jb_close(int) __asm__("close");
int jb_limit(int, const unsigned long*) __asm__("setrlimit"); unsigned jb_alarm(unsigned) __asm__("alarm"); void jb_exit(int) __asm__("_exit");
int jb_file(const char*, unsigned) __asm__("memfd_create"); int jb_clock(int, long*) __asm__("clock_gettime"); int jb_printf(int, const char*, ...) __asm__("dprintf");
}
namespace judge_box {
static char all[4 << 20]; static char* at = all;
static long number() { long n = 0; while (*at >= '0' && *at <= '9') n = n * 10 + (*at++ - '0'); at++; return n; }
static void put(int to, const char* from, long left) { while (left > 0) { long n = jb_write(to, from, left); if (n <= 0) return; from += n; left -= n; } }
static void copy(int from, long most) { static char part[4096]; long n; jb_seek(from, 0, 0); while (most > 0 && (n = jb_read(from, part, most < 4096 ? most : 4096)) > 0) { put(1, part, n); most -= n; } jb_close(from); }
static long now() { long t[2]; jb_clock(1, t); return t[0] * 1000 + t[1] / 1000000; }
__attribute__((constructor)) static void run() {
long size = 0, n; while ((n = jb_read(0, all + size, sizeof all - 1 - size)) > 0) size += n;
const long start = now(), tests = number(); const char* mark = at; while (*at != '\\n') at++; *at++ = 0;
for (long i = 0; i < tests; i++) {
const long length = number(); const char* input = at; at += length;
if (now() - start > ${LAST_START_MS}) { jb_printf(1, "\\n%s -1 0 0\\n\\n%s err\\n", mark, mark); continue; }
int in = jb_file("in", 0), out = jb_file("out", 0), err = jb_file("err", 0), status = 0; long used[18] = {};
put(in, input, length); jb_seek(in, 0, 0);
int child = jb_fork(); if (child < 0) jb_exit(1);
if (!child) {
jb_dup2(in, 0); jb_dup2(out, 1); jb_dup2(err, 2);
const unsigned long cpu[2] = {${seconds}, ${seconds + 1}}, memory[2] = {${megabytes + 64}ul << 20, ${megabytes + 64}ul << 20}, stack[2] = {256ul << 20, 256ul << 20};
jb_limit(0, cpu); jb_limit(9, memory); jb_limit(3, stack); jb_alarm(${seconds * 2 + 1}); return;
}
jb_wait4(child, &status, 0, used); jb_close(in);
jb_printf(1, "\\n%s %d %ld %ld\\n", mark, status, (used[0] + used[2]) * 1000 + (used[1] + used[3]) / 1000, used[4]);
copy(out, 1 << 20); jb_printf(1, "\\n%s err\\n", mark); copy(err, 1500);
}
jb_exit(0);
}
}
#line 1
`;

/** Same tokens in the same order. Numbers may differ by less than 1e-5. */
export function compareOutputs(expected: string, actual: string): boolean {
    if (!expected.trim()) return true;
    if (!actual) return false;

    const tokensExp = expected.trim().split(/\s+/);
    const tokensAct = actual.trim().split(/\s+/);
    if (tokensExp.length !== tokensAct.length) return false;

    for (let i = 0; i < tokensExp.length; i++) {
        const tExp = tokensExp[i];
        const tAct = tokensAct[i];
        if (tExp === tAct) continue;

        try {
            if (BigInt(tExp) === BigInt(tAct)) continue;
            return false;
        } catch {
            // Fall through to floating-point comparison
        }

        const fExp = parseFloat(tExp);
        const fAct = parseFloat(tAct);
        if (!isNaN(fExp) && !isNaN(fAct) && Math.abs(fExp - fAct) < 1e-5) continue;

        return false;
    }
    return true;
}

/** Runs C++ on godbolt.org, a free public service without a key. Throws when it cannot judge. */
export async function runOnCompilerExplorer(code: string, tests: Test[], timeLimit: number, megabytes: number) {
    const mark = `@@${randomUUID()}`;
    const stdin = `${tests.length}\n${mark}\n${tests.map((t) => `${Buffer.byteLength(t.input)}\n${t.input}`).join('')}`;
    const res = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
            source: harness(Math.ceil(timeLimit / 1000), megabytes) + code, lang: 'c++', allowStoreCodeDebug: false,
            options: { userArguments: '-O2 -std=c++17 -fno-diagnostics-show-caret', compilerOptions: { executorRequest: true }, executeParameters: { args: [], stdin } },
        }),
        signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const reply: Reply = await res.json();
    if (!reply.buildResult) throw new Error('The program was not built');
    return readReply(reply, mark, tests, timeLimit);
}

export function readReply(reply: Reply, mark: string, tests: Test[], timeLimit: number) {
    const compileError = reply.buildResult!.code !== 0 ? text(reply.buildResult!.stderr) : null;
    if (compileError === null && (!reply.didExecute || reply.truncated)) throw new Error(reply.truncated ? 'The output is too long' : 'The program was not run');
    // [before, " status ms KB\nstdout\n", " err\nstderr\n", " status ...", ...]
    const parts = text(reply.stdout).split(mark);
    if (compileError === null && parts.length !== tests.length * 2 + 1) throw new Error('The reply is incomplete');

    let total = 0, most = 0;
    const results = tests.map(({ output: expected }, i) => {
        const same = { testCase: i + 1, expectedOutput: expected };
        if (compileError !== null) return { ...same, verdict: 'Compilation Error', passed: false, time: null, memory: null, output: '', actualOutput: '', compileError };
        const part = parts[i * 2 + 1], cut = part.indexOf('\n');
        const [status, ms, kb] = part.slice(0, cut).trim().split(' ').map(Number), stdout = part.slice(cut + 1).trim(), signal = status & 127;
        total += ms; most = Math.max(most, kb);
        // 24 and 9 are the processor limit, 14 the clock
        const verdict = status === -1 ? 'Not Run'
            : signal === 24 || signal === 14 || ms > timeLimit ? 'Time Limit Exceeded'
                : status !== 0 ? 'Runtime Error'
                    : compareOutputs(expected, stdout) ? 'Accepted' : 'Wrong Answer';
        return {
            ...same, verdict, passed: verdict === 'Accepted', time: `${(ms / 1000).toFixed(3)}s`, memory: `${kb}KB`, output: stdout, actualOutput: stdout,
            ...(verdict === 'Runtime Error' && { runtimeError: parts[i * 2 + 2].slice(4).trim() || (signal === 11 ? 'Segmentation fault' : signal ? `Stopped by signal ${signal}` : `Exit code ${status >> 8}`) }),
        };
    });
    const testsPassed = results.filter((r) => r.passed).length, passed = testsPassed === tests.length;
    return { success: true, verdict: passed ? 'Accepted' : results.find((r) => !r.passed)!.verdict, passed, testsPassed, totalTests: tests.length, time: `${total}ms`, memory: `${most}KB`, results };
}
