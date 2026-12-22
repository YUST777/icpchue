
import React, { useState, useEffect } from 'react';
import { X, Copy, RotateCcw, Check, ExternalLink, Clock, MemoryStick, Tag } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { extensionErrorMessage } from '@/lib/utils/codeforcesUtils';
import { extensionAtLeast, SAFE_SOURCE_EXTENSION } from '@/lib/utils/extensionVersion';

interface SubmissionDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    submissionId: number | null;
    contestId: string;
    urlType?: string;
    groupId?: string;
    onRestoreCode: (code: string) => void;
}

export default function SubmissionDetailModal({ 
    isOpen, 
    onClose, 
    submissionId,
    contestId,
    urlType = 'contest',
    groupId,
    onRestoreCode 
}: SubmissionDetailModalProps) {
    const [loading, setLoading] = useState(false);
    const [submission, setSubmission] = useState<any>(null);
    const [copied, setCopied] = useState(false);
    const [sourceLoading, setSourceLoading] = useState(false);
    const [sourceError, setSourceError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen && submissionId) {
            setSourceError(null);
            setSourceLoading(false);
            fetchSubmission();
        } else {
            setSubmission(null);
            setSourceLoading(false);
            setSourceError(null);
        }
    }, [isOpen, submissionId]); // eslint-disable-line react-hooks/exhaustive-deps

    const fetchSubmission = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/submissions/cf/${submissionId}`);
            const data = await res.json();
            if (data.success) {
                setSubmission(data);
                if (!data.sourceCode && data.cfSubmissionId) {
                    requestSource(data);
                }
            }
        } catch (err) {
            console.error('Failed to fetch submission details:', err);
        } finally {
            setLoading(false);
        }
    };

    const requestSource = (submissionData: any) => {
        if (typeof window === 'undefined') return;
        if (!document.getElementById('verdict-extension-installed')) {
            setSourceError('Install or update Verdict Helper, then refresh this page to load Codeforces source.');
            return;
        }

        setSourceLoading(true);
        setSourceError(null);
        const requestId = `source-${submissionData.cfSubmissionId}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        let timer = 0;
        const cleanup = () => {
            window.clearTimeout(timer);
            window.removeEventListener('message', onMessage);
            setSourceLoading(false);
        };
        const onMessage = (event: MessageEvent) => {
            if (event.source !== window || event.data?.type !== 'VERDICT_SUBMISSION_SOURCE_RESULT' || event.data.requestId !== requestId) return;
            cleanup();
            if (event.data.success && typeof event.data.sourceCode === 'string') {
                setSubmission((current: any) => current ? { ...current, sourceCode: event.data.sourceCode } : current);
                // Persist the exact Codeforces source so the student and mentor
                // see the same code on later opens, without sending cookies.
                // Older extensions could return another submission's page.
                if (extensionAtLeast(SAFE_SOURCE_EXTENSION)) fetch(`/api/submissions/cf/${submissionData.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ sourceCode: event.data.sourceCode }),
                }).catch(() => {});
            } else {
                const errors: Record<string, string> = {
                    NOT_LOGGED_IN: 'Log into Codeforces in this browser to load the source.',
                    CLOUDFLARE_CHALLENGE: 'Open Codeforces once, complete any challenge, then try again.',
                    SOURCE_NOT_AVAILABLE: 'Codeforces did not make source available for this submission.',
                };
                setSourceError(errors[event.data.error] || extensionErrorMessage(event.data.error) || 'Could not load source from Codeforces. Use “CF Original”.');
            }
        };
        window.addEventListener('message', onMessage);
        window.postMessage({
            type: 'VERDICT_GET_SUBMISSION_SOURCE',
            payload: {
                requestId,
                contestId: submissionData.contestId || contestId,
                urlType: submissionData.urlType || urlType,
                groupId: submissionData.groupId || groupId || null,
                submissionId: submissionData.cfSubmissionId,
            },
        }, '*');
        timer = window.setTimeout(() => {
            cleanup();
            setSourceError('The extension did not respond. Reload the page and try again.');
        }, 45_000);
    };

    const handleCopy = () => {
        if (!submission?.sourceCode) return;
        navigator.clipboard.writeText(submission.sourceCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/80 backdrop-blur-md"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative bg-[#1B1B1B] border border-[var(--color-line)] rounded-[12px] w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                
                {/* Header */}
                <div className="p-4 border-b border-[var(--color-line)] flex items-center justify-between bg-[#1B1B1B]">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-white/[0.04]">
                            <RotateCcw size={18} className="text-[#E8C15A]" />
                        </div>
                        <div>
                            <h3 className="text-sm font-medium text-white">Submission Detail</h3>
                            <p className="text-[10px] text-[var(--color-text-muted)] font-mono">ID: #{submission?.cfSubmissionId || submissionId}</p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-2 hover:bg-white/[0.08] rounded-lg transition-colors text-[var(--color-text-muted)] hover:text-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                    {loading ? (
                        <div className="space-y-6">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {[0, 1, 2, 3].map((i) => (
                                    <div key={i} className="p-3 bg-white/[0.04] rounded-[9px] border border-[var(--color-line)] space-y-2">
                                        <Skeleton className="h-3 w-12" />
                                        <Skeleton className="h-4 w-16" />
                                    </div>
                                ))}
                            </div>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <Skeleton className="h-3 w-24" />
                                    <Skeleton className="h-8 w-16 rounded-lg" />
                                </div>
                                <Skeleton className="h-[300px] w-full rounded-[9px]" />
                            </div>
                        </div>
                    ) : submission ? (
                        <div className="space-y-6">
                            {/* Summary Stats */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="p-3 bg-white/[0.04] rounded-[9px] border border-[var(--color-line)]">
                                    <div className="flex items-center gap-2 mb-1 text-[var(--color-text-muted)]">
                                        <Tag size={12} />
                                        <span className="text-[10px] uppercase font-medium tracking-wider">Verdict</span>
                                    </div>
                                    <p className={`text-sm font-medium ${
                                        submission.verdict === 'Accepted' || submission.verdict === 'OK' 
                                        ? 'text-[#4ADE80]' : 'text-[#FF7A66]'
                                    }`}>
                                        {submission.verdict}
                                    </p>
                                </div>
                                <div className="p-3 bg-white/[0.04] rounded-[9px] border border-[var(--color-line)]">
                                    <div className="flex items-center gap-2 mb-1 text-[var(--color-text-muted)]">
                                        <Clock size={12} />
                                        <span className="text-[10px] uppercase font-medium tracking-wider">Time</span>
                                    </div>
                                    <p className="text-sm font-medium text-white">{submission.timeMs} ms</p>
                                </div>
                                <div className="p-3 bg-white/[0.04] rounded-[9px] border border-[var(--color-line)]">
                                    <div className="flex items-center gap-2 mb-1 text-[var(--color-text-muted)]">
                                        <MemoryStick size={12} />
                                        <span className="text-[10px] uppercase font-medium tracking-wider">Memory</span>
                                    </div>
                                    <p className="text-sm font-medium text-white">{submission.memoryKb} KB</p>
                                </div>
                                <div className="p-3 bg-white/[0.04] rounded-[9px] border border-[var(--color-line)]">
                                    <div className="flex items-center gap-2 mb-1 text-[var(--color-text-muted)]">
                                        <div className="w-3 h-3 rounded-full border border-white/40" />
                                        <span className="text-[10px] uppercase font-medium tracking-wider">Language</span>
                                    </div>
                                    <p className="text-sm font-medium text-white truncate">{submission.language}</p>
                                </div>
                            </div>

                            {/* Source Code */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Source Code</span>
                                    <div className="flex items-center gap-2">
                                        <button 
                                            onClick={handleCopy}
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.12] border border-[var(--color-line)] rounded-lg text-xs transition-all active:scale-95"
                                        >
                                            {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                                            {copied ? 'Copied!' : 'Copy'}
                                        </button>
                                        <a
                                            href={urlType === 'group' && groupId
                                                ? `https://codeforces.com/group/${groupId}/contest/${contestId}/submission/${submission.cfSubmissionId}`
                                                : urlType === 'gym'
                                                    ? `https://codeforces.com/gym/${contestId}/submission/${submission.cfSubmissionId}`
                                                    : `https://codeforces.com/contest/${contestId}/submission/${submission.cfSubmissionId}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#E8C15A]/10 hover:bg-[#E8C15A]/20 border border-[#E8C15A]/20 rounded-lg text-xs text-[#E8C15A] transition-all"
                                        >
                                            <ExternalLink size={14} />
                                            CF Original
                                        </a>
                                    </div>
                                </div>
                                <div className="relative group">
                                    <pre className="p-4 bg-[var(--color-surface)] rounded-[9px] border border-[var(--color-line)] text-[11px] font-mono leading-relaxed overflow-x-auto max-h-[400px] custom-scrollbar text-gray-300">
                                        <code>{submission.sourceCode || (sourceLoading
                                            ? '// Loading source from Codeforces…'
                                            : `// ${sourceError || 'Source code is unavailable. Open “CF Original” to view it on Codeforces.'}`)}</code>
                                    </pre>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="py-20 text-center text-[var(--color-text-muted)] text-sm italic">
                            Could not load submission details.
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="p-4 border-t border-[var(--color-line)] bg-[#1B1B1B] flex gap-3">
                    <button 
                        onClick={onClose}
                        className="flex-1 py-2.5 bg-white/[0.04] hover:bg-white/[0.12] border border-[var(--color-line)] rounded-[9px] text-sm font-medium transition-colors"
                    >
                        Close
                    </button>
                    <button 
                        onClick={() => {
                            if (submission?.sourceCode) {
                                onRestoreCode(submission.sourceCode);
                                onClose();
                            }
                        }}
                        disabled={!submission?.sourceCode}
                        className="flex-[2] py-2.5 bg-[var(--color-action)] hover:bg-[var(--color-action-hover)] text-black font-medium rounded-[9px] text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Restore to Editor
                    </button>
                </div>
            </div>
        </div>
    );
}
