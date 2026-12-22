'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Copy, Check, Search, ChevronRight, Terminal, CheckCircle2, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { CodeExportPanel } from './CodeExportPanel';
import type { ExportTrainee } from '@/lib/mentor/code-export';

interface CodeEntry {
    key: string;
    display_label?: string;
    sheet_name?: string;
    problem_title?: string;
    contest_id: string;
    problem_id: string;
    code: string;
    language?: string;
    verdict?: string;
    status?: string;
    attempts?: number;
    updated_at: string;
}

interface CodeWorkspaceInspectorProps {
    codeCatalog: CodeEntry[];
    trainee?: ExportTrainee;
}

type VerdictFilter = 'all' | 'ac' | 'wa' | 'tle' | 'draft';

export function CodeWorkspaceInspector({ codeCatalog = [], trainee }: CodeWorkspaceInspectorProps) {
    const [selectedKey, setSelectedKey] = useState<string>(codeCatalog[0]?.key || '');
    const [copied, setCopied] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>('all');

    const filteredCatalog = useMemo(() => {
        return codeCatalog.filter(c => {
            // 1. Verdict filter
            if (verdictFilter === 'ac') {
                const isAc = c.status === 'SOLVED' || (c.verdict || '').toLowerCase().includes('accepted') || c.verdict === 'OK';
                if (!isAc) return false;
            } else if (verdictFilter === 'wa') {
                const isWa = c.status === 'WRONG_ANSWER' || (c.verdict || '').toLowerCase().includes('wrong');
                if (!isWa) return false;
            } else if (verdictFilter === 'tle') {
                const isTle = c.status === 'TIME_LIMIT' || (c.verdict || '').toLowerCase().includes('time');
                if (!isTle) return false;
            } else if (verdictFilter === 'draft') {
                const isDraft = c.status === 'DRAFT' || (c.verdict || '').toLowerCase() === 'draft';
                if (!isDraft) return false;
            }

            // 2. Search query filter
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase();
            return (c.display_label || '').toLowerCase().includes(q) ||
                   (c.problem_title || '').toLowerCase().includes(q) ||
                   (c.sheet_name || '').toLowerCase().includes(q) ||
                   (c.verdict || '').toLowerCase().includes(q) ||
                   (c.key || '').toLowerCase().includes(q) ||
                   (c.contest_id || '').toLowerCase().includes(q) ||
                   (c.problem_id || '').toLowerCase().includes(q);
        });
    }, [codeCatalog, verdictFilter, searchQuery]);

    useEffect(() => {
        if (filteredCatalog.length > 0) {
            if (!selectedKey || !filteredCatalog.some(c => c.key === selectedKey)) {
                setSelectedKey(filteredCatalog[0].key);
            }
        }
    }, [filteredCatalog, selectedKey]);

    const activeEntry = useMemo(() => {
        return filteredCatalog.find(c => c.key === selectedKey) || filteredCatalog[0] || codeCatalog[0];
    }, [filteredCatalog, codeCatalog, selectedKey]);

    const displayedCode = activeEntry?.code || '// No code recorded for this problem.';
    const codeLines = displayedCode.split('\n');

    const handleCopy = () => {
        navigator.clipboard.writeText(displayedCode).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }).catch((err) => {
            console.warn('Clipboard write failed:', err);
        });
    };

    const getVerdictMiniBadge = (entry?: CodeEntry) => {
        if (!entry) return null;
        const v = (entry.verdict || '').toLowerCase();
        const st = entry.status || '';

        if (st === 'SOLVED' || v.includes('accepted') || v === 'ok' || v === 'ac') {
            return (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--color-text-secondary)] bg-white/[0.08] px-1.5 py-0.5 rounded">
                    <CheckCircle2 size={10} /> AC
                </span>
            );
        }
        if (st === 'WRONG_ANSWER' || v.includes('wrong') || v.includes('wa')) {
            return (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-400 bg-red-500/15 px-1.5 py-0.5 rounded border border-red-500/25">
                    <XCircle size={10} /> WA
                </span>
            );
        }
        if (st === 'TIME_LIMIT' || v.includes('time') || v.includes('tle')) {
            return (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-400 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/25">
                    <Clock size={10} /> TLE
                </span>
            );
        }
        if (st === 'DRAFT') {
            return (
                <span className="text-[10px] font-medium text-[var(--color-text-secondary)] bg-white/[0.04] px-1.5 py-0.5 rounded border border-[var(--color-line)]">
                    Draft
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-purple-300 bg-purple-500/15 px-1.5 py-0.5 rounded border border-purple-500/25">
                <AlertTriangle size={10} /> {entry.verdict || 'Attempted'}
            </span>
        );
    };

    const filterButtons: { id: VerdictFilter; label: string }[] = [
        { id: 'all', label: 'All' },
        { id: 'ac', label: 'AC' },
        { id: 'wa', label: 'WA' },
        { id: 'tle', label: 'TLE' },
        { id: 'draft', label: 'Draft' },
    ];

    return (
        <div className="min-w-0 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] p-4 flex flex-col space-y-3">
            {/* Header: Left Title & Right Verdict Filter Pill Selector */}
            <div className="flex flex-wrap items-center justify-between pb-3 border-b border-[var(--color-line)] gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-6 h-6 rounded-lg text-[var(--color-text-secondary)] flex items-center justify-center shrink-0">
                        <Terminal size={13} />
                    </div>
                    <span className="text-xs font-medium text-white tracking-tight">
                        Problem Code Inspector
                    </span>
                    {activeEntry && (
                        <div className="hidden sm:flex items-center gap-1.5 truncate">
                            <span className="text-[11px] font-mono text-[var(--color-text-secondary)] font-medium bg-white/[0.08] px-2 py-0.5 rounded-full">
                                {activeEntry.display_label || `${activeEntry.contest_id} ${activeEntry.problem_id}`}
                            </span>
                            {getVerdictMiniBadge(activeEntry)}
                        </div>
                    )}
                </div>

                {/* Right Corner: Export + Verdict Filter Pills */}
                <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
                {trainee && <CodeExportPanel trainee={trainee} catalog={codeCatalog} />}
                <div className="flex w-full min-w-0 items-center gap-1 bg-black/40 p-0.5 rounded-lg border border-[var(--color-line)] sm:w-auto">
                    {filterButtons.map((btn) => {
                        const isActive = verdictFilter === btn.id;
                        return (
                            <button
                                key={btn.id}
                                type="button"
                                onClick={() => setVerdictFilter(btn.id)}
                                className={`min-h-11 min-w-0 flex-1 px-1 py-2 sm:min-h-0 sm:flex-none sm:px-2 sm:py-0.5 rounded-md text-[11px] font-mono transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
                                    isActive
                                        ? 'text-[#E8C15A] bg-[#E8C15A]/15 border border-[#E8C15A]/30 font-medium shadow-xs'
                                        : 'text-[var(--color-text-secondary)] hover:text-white border border-transparent'
                                }`}
                            >
                                {btn.label}
                            </button>
                        );
                    })}
                </div>
                </div>
            </div>

            {/* 2-Column Layout */}
            <div className="grid min-h-0 grid-cols-1 gap-3 lg:min-h-[420px] lg:grid-cols-12">
                {/* Problems List (4 cols) */}
                <div className="min-w-0 lg:col-span-4 bg-white/[0.04] border border-[var(--color-line)] rounded-[9px] p-2.5 flex flex-col space-y-2">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] w-3.5 h-3.5" />
                        <input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter (e.g. Loops, Lv 1)..."
                            className="w-full bg-black/40 border border-[var(--color-line)] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#E8C15A] transition-colors"
                        />
                    </div>

                    <div className="space-y-1 overflow-y-auto max-h-[220px] sm:max-h-[350px] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden flex-1">
                        {filteredCatalog.length === 0 ? (
                            <div className="text-center py-8 text-xs text-[var(--color-text-secondary)] font-mono">
                                No problems found for filter.
                            </div>
                        ) : (
                            filteredCatalog.map((item) => {
                                const isSelected = (activeEntry?.key === item.key);
                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        onClick={() => setSelectedKey(item.key)}
                                        className={`relative w-full text-left px-3 py-2 rounded-[9px] text-xs flex items-center justify-between transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] cursor-pointer ${
                                            isSelected
                                                ? 'text-[#E8C15A] font-medium bg-[#E8C15A]/10 border border-[#E8C15A]/25 shadow-xs'
                                                : 'text-[var(--color-text-secondary)] hover:text-white hover:bg-white/[0.08] border border-transparent'
                                        }`}
                                    >
                                        <div className="truncate pr-2">
                                            <span className="font-mono block text-xs">
                                                {item.display_label || `${item.contest_id} ${item.problem_id}`}
                                            </span>
                                            {item.problem_title && (
                                                <span className="text-[10px] text-[var(--color-text-secondary)] block truncate mt-0.5">
                                                    {item.problem_title}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            {getVerdictMiniBadge(item)}
                                            <ChevronRight size={12} className={isSelected ? 'text-[#E8C15A]' : 'text-[var(--color-text-secondary)]'} />
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Code Window (8 cols) */}
                <div className="min-w-0 min-h-[240px] lg:min-h-0 lg:col-span-8 bg-[var(--color-page)] border border-[var(--color-line)] rounded-[9px] p-3.5 flex flex-col justify-between shadow-inner">
                    <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[var(--color-line)] text-xs">
                        <div className="flex items-center gap-2 truncate pr-2">
                            <span className="font-mono text-white text-xs font-medium truncate">
                                {activeEntry ? (activeEntry.display_label || `${activeEntry.contest_id} ${activeEntry.problem_id}`) : 'Code Preview'}
                            </span>
                            {activeEntry?.problem_title && (
                                <span className="text-[var(--color-text-secondary)] text-[11px] truncate">
                                    • {activeEntry.problem_title}
                                </span>
                            )}
                            {activeEntry && getVerdictMiniBadge(activeEntry)}
                            {activeEntry?.attempts !== undefined && activeEntry.attempts > 0 && (
                                <span className="text-[10px] text-[var(--color-text-secondary)] font-mono">
                                    (Attempt #{activeEntry.attempts})
                                </span>
                            )}
                        </div>

                        <button
                            onClick={handleCopy}
                            className="min-h-11 px-2.5 py-1 sm:min-h-0 rounded-lg bg-white/[0.04] hover:bg-white/[0.12] active:scale-95 text-[var(--color-text-secondary)] hover:text-white transition-[color,background-color,border-color,opacity,transform] text-xs flex items-center gap-1.5 border border-[var(--color-line)] shrink-0 cursor-pointer"
                        >
                            {copied ? <Check size={12} className="text-[#E8C15A]" /> : <Copy size={12} />}
                            <span>{copied ? 'Copied' : 'Copy'}</span>
                        </button>
                    </div>

                    <div className="font-mono text-xs overflow-x-auto max-h-[340px] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden flex-1 leading-relaxed">
                        <div className="flex text-white">
                            <div className="select-none text-[var(--color-text-secondary)] text-right pr-3.5 border-r border-[var(--color-line)] space-y-0.5 shrink-0 font-mono text-[11px]">
                                {codeLines.map((_, i) => (
                                    <div key={i}>{i + 1}</div>
                                ))}
                            </div>
                            <div className="pl-3.5 space-y-0.5 whitespace-pre flex-1 text-[#E2E2E5]">
                                {codeLines.map((line, i) => (
                                    <div key={i} className="hover:bg-white/[0.08] rounded-xs px-1">
                                        {line || '\n'}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
