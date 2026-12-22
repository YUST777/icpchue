'use client';

import { siteTheme } from '@/lib/editor-theme';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Editor } from '@monaco-editor/react';
import { FileText, XCircle, Filter, ArrowUpDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { getCachedData, fetchWithCache } from '@/lib/cache/api-cache';

interface Submission {
    id: number;
    problemId: string;
    verdict: string;
    timeMs: number;
    memoryKb: number;
    testsPassed?: number | null;
    totalTests?: number | null;
    submittedAt: string;
    attemptNumber?: number | null;
    language: string;
    source: 'judge0' | 'codeforces';
    cfSubmissionId?: number | null;
    sourceCode?: string;
}

/** Everything you sent for one sheet, with its code. */
export function SheetSubmissions({ sheetId }: { sheetId: string }) {
    const { user } = useAuth();
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [submissionsLoading, setSubmissionsLoading] = useState(false);
    const [selectedSubmission, setSelectedSubmission] = useState<{
        id: number;
        verdict: string;
        sourceCode: string;
        submittedAt: string;
        attemptNumber?: number | null;
        problemId: string;
        source: 'judge0' | 'codeforces';
    } | null>(null);
    const [loadingCode, setLoadingCode] = useState(false);

    // Filter and Sort state
    const [verdictFilter, setVerdictFilter] = useState<'all' | 'accepted' | 'wrong'>('all');
    const [problemFilter, setProblemFilter] = useState<string>('all');
    const [sortBy, setSortBy] = useState<'date' | 'time' | 'memory' | 'problem'>('date');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

    const fetchSubmissions = useCallback(async () => {
        if (!user || !sheetId) return;
        const subUrl = `/api/submissions?sheetId=${sheetId}&limit=100`;
        const cachedSubs = getCachedData<any>(subUrl);
        if (cachedSubs?.submissions && submissions.length === 0) {
            setSubmissions(cachedSubs.submissions);
        } else {
            setSubmissionsLoading(true);
        }
        try {
            const data = await fetchWithCache<any>(subUrl, {
                credentials: 'include'
            }, 60);
            if (data?.submissions) {
                setSubmissions(data.submissions);
            }
        } catch (error) {
            console.error('Failed to fetch submissions:', error);
        } finally {
            setSubmissionsLoading(false);
        }
    }, [user, sheetId, submissions.length]);

    useEffect(() => {
        if (sheetId) {
            fetchSubmissions();
        }
    }, [sheetId, fetchSubmissions]);

    // Computed filtered and sorted submissions
    const filteredSubmissions = useMemo(() => {
        let result = [...submissions];
        if (verdictFilter === 'accepted') result = result.filter(s => s.verdict === 'Accepted');
        else if (verdictFilter === 'wrong') result = result.filter(s => s.verdict !== 'Accepted');
        if (problemFilter !== 'all') result = result.filter(s => s.problemId === problemFilter);

        result.sort((a, b) => {
            let comparison = 0;
            switch (sortBy) {
                case 'date': comparison = new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime(); break;
                case 'time': comparison = (a.timeMs || 0) - (b.timeMs || 0); break;
                case 'memory': comparison = (a.memoryKb || 0) - (b.memoryKb || 0); break;
                case 'problem': comparison = a.problemId.localeCompare(b.problemId); break;
            }
            return sortOrder === 'desc' ? -comparison : comparison;
        });
        return result;
    }, [submissions, verdictFilter, problemFilter, sortBy, sortOrder]);

    const uniqueProblems = useMemo(() => {
        const ids = new Set(submissions.map(s => s.problemId));
        return Array.from(ids).sort();
    }, [submissions]);

    const viewSubmissionCode = async (sub: Submission) => {
        if (sub.source === 'judge0') {
            // Fetch full source code from Judge0 submission detail
            setLoadingCode(true);
            try {
                const res = await fetch(`/api/submissions/${sub.id}`, {
                    credentials: 'include'
                });
                if (res.ok) {
                    const data = await res.json();
                    const detail = data.submission;
                    setSelectedSubmission({
                        id: detail.id,
                        verdict: detail.verdict,
                        sourceCode: detail.sourceCode || '// Source code not available',
                        submittedAt: detail.submittedAt,
                        attemptNumber: detail.attemptNumber,
                        problemId: sub.problemId,
                        source: 'judge0'
                    });
                }
            } catch (error) {
                console.error('Failed to fetch submission code:', error);
            } finally {
                setLoadingCode(false);
            }
        } else {
            // CF submission — fetch from cf_submissions detail
            setLoadingCode(true);
            try {
                const res = await fetch(`/api/submissions/cf/${sub.id}`, {
                    credentials: 'include'
                });
                if (res.ok) {
                    const data = await res.json();
                    setSelectedSubmission({
                        id: sub.id,
                        verdict: sub.verdict,
                        sourceCode: data.sourceCode || '// Source code was not saved for this Codeforces submission',
                        submittedAt: sub.submittedAt,
                        attemptNumber: null,
                        problemId: sub.problemId,
                        source: 'codeforces'
                    });
                } else {
                    // Fallback — just show what we have
                    setSelectedSubmission({
                        id: sub.id,
                        verdict: sub.verdict,
                        sourceCode: '// Source code not available for Codeforces submissions',
                        submittedAt: sub.submittedAt,
                        attemptNumber: null,
                        problemId: sub.problemId,
                        source: 'codeforces'
                    });
                }
            } catch {
                setSelectedSubmission({
                    id: sub.id,
                    verdict: sub.verdict,
                    sourceCode: '// Could not fetch source code',
                    submittedAt: sub.submittedAt,
                    attemptNumber: null,
                    problemId: sub.problemId,
                    source: 'codeforces'
                });
            } finally {
                setLoadingCode(false);
            }
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
            month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        });
    };

    return (
        <>
            {submissionsLoading ? (
                <div className="p-4 space-y-2">
                    {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}
                </div>
            ) : submissions.length === 0 ? (
                <div className="text-center py-20">
                    <FileText className="mx-auto text-[var(--color-text-secondary)] mb-3" size={48} />
                    <p className="text-[var(--color-text-secondary)]">No submissions yet</p>
                </div>
            ) : (
                <>
                    <div className="flex flex-wrap items-center gap-3 p-4 border-b border-[var(--color-line)]">
                        <Filter size={16} className="text-[var(--color-text-secondary)]" />
                        <select
                            value={verdictFilter}
                            onChange={(e) => setVerdictFilter(e.target.value as any)}
                            className="bg-[var(--color-raised)] border border-[var(--color-line)] rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none"
                        >
                            <option value="all">All Verdicts</option>
                            <option value="accepted">Accepted</option>
                            <option value="wrong">Wrong</option>
                        </select>
                        <select
                            value={problemFilter}
                            onChange={(e) => setProblemFilter(e.target.value)}
                            className="bg-[var(--color-raised)] border border-[var(--color-line)] rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none"
                        >
                            <option value="all">All Problems</option>
                            {uniqueProblems.map(p => <option key={p} value={p}>Problem {p}</option>)}
                        </select>
                        <div className="w-px h-6 bg-white/[0.08]" />
                        <ArrowUpDown size={16} className="text-[var(--color-text-secondary)]" />
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as any)}
                            className="bg-[var(--color-raised)] border border-[var(--color-line)] rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none"
                        >
                            <option value="date">Date</option>
                            <option value="time">Runtime</option>
                            <option value="memory">Memory</option>
                            <option value="problem">Problem</option>
                        </select>
                        <button
                            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                            className="px-3 py-1.5 bg-white/[0.04] border border-[var(--color-line)] rounded-lg text-sm"
                        >
                            {sortOrder === 'desc' ? '↓ Desc' : '↑ Asc'}
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-[var(--color-line)] text-[var(--color-text-secondary)] text-left">
                                    <th className="px-4 py-3 font-medium">When</th>
                                    <th className="px-4 py-3 font-medium">Problem</th>
                                    <th className="px-4 py-3 font-medium">Source</th>
                                    <th className="px-4 py-3 font-medium">Verdict</th>
                                    <th className="px-4 py-3 font-medium">Time</th>
                                    <th className="px-4 py-3 font-medium">Memory</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSubmissions.map((sub) => (
                                    <tr
                                        key={`${sub.source}-${sub.id}`}
                                        className="border-b border-[var(--color-line)] hover:bg-white/[0.08] transition-colors cursor-pointer"
                                        onClick={() => viewSubmissionCode(sub)}
                                    >
                                        <td className="px-4 py-3 text-[var(--color-text-secondary)] whitespace-nowrap">{formatDate(sub.submittedAt)}</td>
                                        <td className="px-4 py-3">
                                            <span className="font-medium text-[#5596FB]">{sub.problemId}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            {sub.source === 'codeforces' ? (
                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.04] border border-[var(--color-line)] text-[12px] font-medium text-[var(--color-text-secondary)]">CF</span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.04] border border-[var(--color-line)] text-[12px] font-medium text-[var(--color-text-secondary)]">Judge</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`font-medium ${sub.verdict === 'Accepted' ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-secondary)]'}`}>
                                                {sub.verdict}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-[var(--color-text-secondary)]">{sub.timeMs > 0 ? `${sub.timeMs} ms` : '-'}</td>
                                        <td className="px-4 py-3 text-[var(--color-text-secondary)]">{sub.memoryKb > 0 ? `${Math.round(sub.memoryKb / 1024)} KB` : '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
            {/* Outside the zoomed room, so it covers the whole screen */}
            {typeof document !== 'undefined' && createPortal(
            (selectedSubmission || loadingCode) && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 text-white p-4 animate-fade-in" onClick={() => setSelectedSubmission(null)}>
                    <div className="bg-[var(--color-raised)] rounded-[9px] border border-[var(--color-line)] shadow-2xl w-[98%] h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
                        {loadingCode ? (
                            <div className="flex-1 p-6 space-y-3">
                                <Skeleton className="h-6 w-48 rounded" />
                                <Skeleton className="h-[70vh] w-full rounded-[9px]" />
                            </div>
                        ) : selectedSubmission && (
                            <>
                                <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-line)] bg-[var(--color-raised)]">
                                    <div>
                                        <h3 className="text-xl font-medium text-white">
                                            {selectedSubmission.source === 'codeforces' ? 'CF' : 'Judge0'} Submission #{selectedSubmission.id}
                                        </h3>
                                        <div className="flex items-center gap-2 mt-1 text-sm text-[var(--color-text-secondary)]">
                                            <span>Problem {selectedSubmission.problemId}</span>
                                            {selectedSubmission.attemptNumber && <span>• Attempt #{selectedSubmission.attemptNumber}</span>}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className={`px-4 py-1.5 rounded-full text-sm font-medium ${selectedSubmission.verdict === 'Accepted' ? 'bg-[var(--color-accent)] text-[var(--color-page)]' : 'bg-white/[0.08] text-white'}`}>
                                            {selectedSubmission.verdict}
                                        </span>
                                        <button onClick={() => setSelectedSubmission(null)} className="p-2 hover:bg-white/[0.12] rounded-lg transition-colors text-[var(--color-text-secondary)] hover:text-white">
                                            <XCircle size={24} />
                                        </button>
                                    </div>
                                </div>
                                <div className="flex-1 bg-[var(--color-raised)]">
                                    <Editor
                                        height="100%"
                                        defaultLanguage="cpp"
                                        theme="icpchue"
                                        beforeMount={siteTheme}
                                        value={selectedSubmission.sourceCode}
                                        options={{ readOnly: true, minimap: { enabled: false }, fontSize: 14, automaticLayout: true, padding: { top: 32, bottom: 32 } }}
                                    />
                                </div>
                            </>
                        )}
                    </div>
                </div>
            ),
                document.body,
            )}
        </>
    );
}
