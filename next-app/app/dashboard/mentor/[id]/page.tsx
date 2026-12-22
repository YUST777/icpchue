'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AlertTriangle, ChevronDown, ChevronRight, CheckCircle2, XCircle, Clock, Circle, Search, BarChart3, ArrowLeft } from 'lucide-react';
import { TraineeProfileCard } from '@/components/dashboard/mentor/TraineeProfileCard';
import { TraineeTabNav, TabId } from '@/components/dashboard/mentor/TraineeTabNav';
import { SheetProgressBreakdown } from '@/components/dashboard/mentor/SheetProgressBreakdown';
import { ActivityHeatmap90Days } from '@/components/dashboard/mentor/ActivityHeatmap90Days';
import { RecentSubmissionsTable } from '@/components/dashboard/mentor/RecentSubmissionsTable';
import { CodeWorkspaceInspector } from '@/components/dashboard/mentor/CodeWorkspaceInspector';
import { CodeMatchesPanel, type StudentIntegrity } from '@/components/dashboard/mentor/integrity/CodeMatchesPanel';
import { ProblemTimeView } from '@/components/dashboard/mentor/ProblemTimeView';
import { SessionWatchView } from '@/components/dashboard/mentor/SessionWatchView';
import { AttendanceView } from '@/components/dashboard/mentor/AttendanceView';
import DisciplineTracker from '@/components/dashboard/discipline/DisciplineTracker';
import { Skeleton } from '@/components/ui/Skeleton';

export default function TraineeDossierPage() {
    const params = useParams();
    const router = useRouter();
    const rawIdParam = params?.id as string;
    const studentIdParam = rawIdParam ? decodeURIComponent(rawIdParam) : '';

    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<TabId>(() => {
        if (typeof window !== 'undefined') {
            const saved = sessionStorage.getItem('mentor_dossier_tab');
            if (saved) return saved as TabId;
        }
        return 'overview';
    });
    const [expandedSheetId, setExpandedSheetId] = useState<number | string | null>(null);
    const [progressSearch, setProgressSearch] = useState('');
    const [selectedLevelId, setSelectedLevelId] = useState<string>('all');
    const [loadError, setLoadError] = useState<string | null>(null);
    const [timeHorizon, setTimeHorizon] = useState<'all' | '24h' | '7d' | '30d' | '90d'>('all');

    const handleTabChange = (tab: TabId) => {
        setActiveTab(tab);
        if (typeof window !== 'undefined') {
            try { sessionStorage.setItem('mentor_dossier_tab', tab); } catch {}
        }
    };

    // Submissions pagination with deduplication
    const [submissionsList, setSubmissionsList] = useState<any[]>([]);
    const [loadingMoreSubs, setLoadingMoreSubs] = useState(false);
    // Code matches with other students (Cheating Flags tab + its badge).
    const [integrity, setIntegrity] = useState<StudentIntegrity | null>(null);
    const [integrityLoading, setIntegrityLoading] = useState(false);
    const integrityUserId = data?.profile?.user_id as number | undefined;
    useEffect(() => {
        if (!integrityUserId) return;
        let cancelled = false;
        setIntegrityLoading(true);
        fetch(`/api/mentor/integrity/student/${integrityUserId}`, { credentials: 'include' })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => { if (!cancelled) setIntegrity(d); })
            .catch(() => {})
            .finally(() => { if (!cancelled) setIntegrityLoading(false); });
        return () => { cancelled = true; };
    }, [integrityUserId]);

    const fetchDossier = async (signal?: AbortSignal) => {
        if (!studentIdParam) return;
        // Never show the previous trainee's dossier under a new URL.
        setLoading(true);
        setData(null);
        setSubmissionsList([]);
        setLoadError(null);
        const savedTab = typeof window !== 'undefined' ? sessionStorage.getItem('mentor_dossier_tab') : null;
        if (savedTab) setActiveTab(savedTab as TabId);
        setExpandedSheetId(null);
        setTimeHorizon('all');
        try {
            const res = await fetch(`/api/mentor/trainee/${encodeURIComponent(studentIdParam)}?sub_limit=100&sub_offset=0`, { signal });
            if (res.ok) {
                const resData = await res.json();
                setData(resData);
                setSubmissionsList(resData.recent_submissions || []);
            } else if (res.status === 401 || res.status === 403) {
                router.replace('/dashboard');
            } else if (res.status !== 404) {
                setLoadError('Could not load this dossier. Please try again.');
            }
        } catch (err) {
            if ((err as Error)?.name === 'AbortError') return;
            console.error('Failed to fetch trainee dossier:', err);
            setLoadError('Network error while loading this dossier.');
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    };

    const loadMoreSubmissions = async () => {
        if (loadingMoreSubs || !studentIdParam) return;
        setLoadingMoreSubs(true);
        try {
            const offset = submissionsList.length;
            const res = await fetch(`/api/mentor/trainee/${encodeURIComponent(studentIdParam)}?sub_limit=100&sub_offset=${offset}`);
            if (res.ok) {
                const resData = await res.json();
                const newSubs = resData.recent_submissions || [];
                setSubmissionsList(prev => {
                    const existingIds = new Set(prev.map(s => s.id));
                    const uniqueNew = newSubs.filter((s: any) => !existingIds.has(s.id));
                    return [...prev, ...uniqueNew];
                });
            }
        } catch (err) {
            console.error('Failed to load more submissions:', err);
        } finally {
            setLoadingMoreSubs(false);
        }
    };

    useEffect(() => {
        const controller = new AbortController();
        fetchDossier(controller.signal);
        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [studentIdParam]);

    const toggleSheet = (id: number | string) => {
        setExpandedSheetId(expandedSheetId === id ? null : id);
    };

    const filteredSubmissionsList = useMemo(() => {
        if (timeHorizon === 'all') return submissionsList;
        const now = Date.now();
        const durationMap = {
            '24h': 24 * 60 * 60 * 1000,
            '7d': 7 * 24 * 60 * 60 * 1000,
            '30d': 30 * 24 * 60 * 60 * 1000,
            '90d': 90 * 24 * 60 * 60 * 1000,
        };
        const cutoff = now - durationMap[timeHorizon];
        return submissionsList.filter((s: any) => {
            const t = s.submitted_at ? new Date(s.submitted_at).getTime() : 0;
            return t >= cutoff;
        });
    }, [submissionsList, timeHorizon]);

    const filteredCodeCatalog = useMemo(() => {
        const catalog = data?.code_catalog || [];
        if (timeHorizon === 'all') return catalog;
        const now = Date.now();
        const durationMap = {
            '24h': 24 * 60 * 60 * 1000,
            '7d': 7 * 24 * 60 * 60 * 1000,
            '30d': 30 * 24 * 60 * 60 * 1000,
            '90d': 90 * 24 * 60 * 60 * 1000,
        };
        const cutoff = now - durationMap[timeHorizon];
        return catalog.filter((c: any) => {
            const t = c.updated_at ? new Date(c.updated_at).getTime() : 0;
            return t >= cutoff;
        });
    }, [data?.code_catalog, timeHorizon]);

    // The trainee's main level: where they solved the most, else their
    // training level. Overview and Progress Matrix open on it.
    const mainLevel = useMemo<string | null>(() => {
        const sheets: any[] = data?.sheet_progress || [];
        const solvedByLevel = new Map<string, number>();
        for (const sh of sheets) {
            const lvl = String(sh.level_number ?? '');
            if (lvl) solvedByLevel.set(lvl, (solvedByLevel.get(lvl) || 0) + (Number(sh.solved) || 0));
        }
        let best: string | null = null;
        for (const [lvl, n] of solvedByLevel) if (n > 0 && (best === null || n > (solvedByLevel.get(best) || 0))) best = lvl;
        const training = data?.profile?.training_level;
        return best ?? (training != null ? String(training) : (sheets[0]?.level_number != null ? String(sheets[0].level_number) : null));
    }, [data?.sheet_progress, data?.profile?.training_level]);
    const levelPicked = React.useRef(false);
    useEffect(() => {
        if (!levelPicked.current && mainLevel != null) {
            levelPicked.current = true;
            setSelectedLevelId(mainLevel);
        }
    }, [mainLevel]);

    const filteredSheets = useMemo(() => {
        if (!data?.sheet_progress) return [];
        let list = data.sheet_progress;

        if (selectedLevelId !== 'all') {
            list = list.filter((s: any) => String(s.level_number ?? '') === selectedLevelId);
        }

        if (progressSearch.trim()) {
            const q = progressSearch.toLowerCase();
            list = list.filter((s: any) => {
                const name = (s.name || '').toLowerCase();
                const letter = (s.sheet_letter || '').toLowerCase();
                const matchSheet = name.includes(q) || letter.includes(q);
                const matchProb = s.problems?.some((p: any) => {
                    const pTitle = (p.title || '').toLowerCase();
                    const pLetter = (p.problem_letter || '').toLowerCase();
                    return pTitle.includes(q) || pLetter.includes(q);
                });
                return matchSheet || matchProb;
            });
        }

        return list;
    }, [data?.sheet_progress, selectedLevelId, progressSearch]);

    if (loading) {
        return (
            <div key="loading" className="min-w-0 space-y-4 max-w-7xl mx-auto" role="status" aria-label="Loading trainee dossier">
                {/* Back link */}
                <Skeleton className="h-4 w-28 rounded" />

                {/* TraineeProfileCard skeleton */}
                <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] p-5 md:p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                            <Skeleton className="w-16 h-16 rounded-[12px] shrink-0" />
                            <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Skeleton className="h-6 w-36 max-w-full rounded-lg sm:w-44" />
                                    <Skeleton className="h-5 w-20 rounded-full" />
                                </div>
                                <Skeleton className="h-3.5 w-32 rounded" />
                                <Skeleton className="h-3 w-48 max-w-full rounded" />
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="min-w-0 bg-white/[0.04] border border-[var(--color-line)] rounded-[9px] p-2 sm:p-3 text-center space-y-1">
                                    <Skeleton className="h-6 w-12 mx-auto rounded" />
                                    <Skeleton className="h-3 w-16 mx-auto rounded" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Tabs nav skeleton */}
                <div className="flex gap-2 overflow-x-auto pb-1">
                    {[1, 2, 3, 4, 5, 6].map(i => (
                        <Skeleton key={i} className="h-9 w-24 rounded-[9px] shrink-0" />
                    ))}
                </div>

                {/* Heatmap & content skeleton */}
                <div className="space-y-4">
                    <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] p-5">
                        <Skeleton className="h-4 w-36 rounded mb-4" />
                        <Skeleton className="h-32 w-full rounded-[9px]" />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <Skeleton className="h-64 rounded-[12px]" />
                        <Skeleton className="h-64 rounded-[12px]" />
                    </div>
                </div>
            </div>
        );
    }

    if (!data || !data.profile) {
        return (
            <div className="p-8 flex flex-col items-center justify-center space-y-3 text-center">
                <div className="p-3 rounded-full bg-red-500/10 border border-red-500/20 text-red-400">
                    <AlertTriangle size={24} />
                </div>
                <h1 className="text-base font-medium text-white">{loadError ? 'Could not load dossier' : 'Trainee Not Found'}</h1>
                <p className="text-xs text-[var(--color-text-secondary)]">{loadError || `No trainee records matched identifier: ${studentIdParam}`}</p>
                <button
                    onClick={() => router.push('/dashboard/mentor')}
                    className="px-3 py-1.5 rounded-lg bg-[var(--color-action)] text-black font-medium text-xs transition-[color,background-color,border-color,opacity,transform] hover:bg-[var(--color-action-hover)]"
                >
                    Return to Trainees Directory
                </button>
            </div>
        );
    }

    const { 
        profile, 
        metrics, 
        sheet_progress, 
        heatmap_data, 
        code_catalog, 
        flagged_problems, 
        behavioral_analysis,
        submissions_total
    } = data;

    const hasMoreSubmissions = submissionsList.length < (submissions_total || 0);

    const renderProblemBadge = (prob: any) => {
        const st = prob.status;
        const attempts = prob.attempts > 0 ? ` (#${prob.attempts})` : '';

        if (st === 'SOLVED') {
            return (
                <div className="p-2.5 rounded-[9px] text-xs flex items-center justify-between border bg-[#E8C15A]/10 border-[#E8C15A]/30 text-white transition-[color,background-color,border-color,opacity,transform]">
                    <div className="flex items-center gap-2 truncate pr-1">
                        <CheckCircle2 size={13} className="text-[#E8C15A] shrink-0" />
                        <span className="font-medium text-[#E8C15A]">{prob.problem_letter}.</span>
                        <span className="truncate font-medium">{prob.title}</span>
                    </div>
                    <span className="text-[10px] font-mono font-medium text-[#E8C15A] shrink-0">
                        Accepted{attempts}
                    </span>
                </div>
            );
        }

        if (st === 'WRONG_ANSWER') {
            return (
                <div className="p-2.5 rounded-[9px] text-xs flex items-center justify-between border bg-red-500/10 border-red-500/30 text-white transition-[color,background-color,border-color,opacity,transform]">
                    <div className="flex items-center gap-2 truncate pr-1">
                        <XCircle size={13} className="text-red-400 shrink-0" />
                        <span className="font-medium text-red-400">{prob.problem_letter}.</span>
                        <span className="truncate font-medium">{prob.title}</span>
                    </div>
                    <span className="text-[10px] font-mono font-medium text-red-400 shrink-0">
                        Wrong Answer{attempts}
                    </span>
                </div>
            );
        }

        if (st === 'TIME_LIMIT') {
            return (
                <div className="p-2.5 rounded-[9px] text-xs flex items-center justify-between border bg-amber-500/10 border-amber-500/30 text-white transition-[color,background-color,border-color,opacity,transform]">
                    <div className="flex items-center gap-2 truncate pr-1">
                        <Clock size={13} className="text-amber-400 shrink-0" />
                        <span className="font-medium text-amber-400">{prob.problem_letter}.</span>
                        <span className="truncate font-medium">{prob.title}</span>
                    </div>
                    <span className="text-[10px] font-mono font-medium text-amber-400 shrink-0">
                        Time Limit{attempts}
                    </span>
                </div>
            );
        }

        if (st === 'MEMORY_LIMIT' || st === 'RUNTIME_ERROR') {
            return (
                <div className="p-2.5 rounded-[9px] text-xs flex items-center justify-between border bg-purple-500/10 border-purple-500/30 text-white transition-[color,background-color,border-color,opacity,transform]">
                    <div className="flex items-center gap-2 truncate pr-1">
                        <AlertTriangle size={13} className="text-purple-400 shrink-0" />
                        <span className="font-medium text-purple-400">{prob.problem_letter}.</span>
                        <span className="truncate font-medium">{prob.title}</span>
                    </div>
                    <span className="text-[10px] font-mono font-medium text-purple-300 shrink-0">
                        {st === 'MEMORY_LIMIT' ? 'Memory Limit' : 'Runtime Error'}{attempts}
                    </span>
                </div>
            );
        }

        if (st === 'ATTEMPTED') {
            return (
                <div className="p-2.5 rounded-[9px] text-xs flex items-center justify-between border bg-amber-500/10 border-amber-500/25 text-white transition-[color,background-color,border-color,opacity,transform]">
                    <div className="flex items-center gap-2 truncate pr-1">
                        <Clock size={13} className="text-amber-400 shrink-0" />
                        <span className="font-medium text-amber-400">{prob.problem_letter}.</span>
                        <span className="truncate font-medium">{prob.title}</span>
                    </div>
                    <span className="text-[10px] font-mono font-medium text-amber-400 shrink-0">
                        Attempted{attempts}
                    </span>
                </div>
            );
        }

        // NOT_STARTED
        return (
            <div className="p-2.5 rounded-[9px] text-xs flex items-center justify-between border bg-white/[0.04] border-[var(--color-line)] text-[var(--color-text-secondary)] transition-[color,background-color,border-color,opacity,transform]">
                <div className="flex items-center gap-2 truncate pr-1">
                    <Circle size={11} className="text-[var(--color-text-secondary)] shrink-0" />
                    <span className="font-medium text-[var(--color-text-secondary)]">{prob.problem_letter}.</span>
                    <span className="truncate font-medium">{prob.title}</span>
                </div>
                <span className="text-[10px] font-mono text-[var(--color-text-secondary)] shrink-0">
                    Not Started
                </span>
            </div>
        );
    };

    return (
        <div className="min-w-0 w-full space-y-3 animate-fade-in text-white pb-12">
            {/* 1. Single Unified Profile & KPI Bento Widget */}
            <Link
                href="/dashboard/mentor"
                className="inline-flex min-h-11 items-center gap-1.5 text-xs text-[var(--color-text-secondary)] hover:text-white px-1 py-2 transition-colors sm:min-h-0 sm:py-1"
            >
                <ArrowLeft size={14} /> All trainees
            </Link>

            <TraineeProfileCard 
                profile={profile}
                integrity={integrity && integrity.verdict !== 'clean' ? integrity.verdict : null} 
                metrics={metrics || {}} 
            />

            {/* 2. Navigation Tabs & Time Horizon Selector */}
            <div className="sticky top-14 z-30 flex flex-col items-stretch justify-between gap-2 rounded-[12px] bg-[var(--color-page)]/95 py-1 sm:static sm:z-auto sm:bg-transparent sm:py-0 sm:backdrop-blur-none xl:flex-row xl:items-start">
                <TraineeTabNav 
                    activeTab={activeTab} 
                    onChange={handleTabChange} 
                    flagsCount={integrity ? integrity.matches.length + integrity.traps.length + (integrity.commentFlags?.length || 0) : 0}
                />

                {/* Global Time Filter Pills */}
                <div role="group" aria-label="Time range" className="flex w-full min-w-0 items-center gap-1 bg-[var(--color-surface)] border border-[var(--color-line)] p-1 rounded-[12px] shadow-xs sm:w-auto sm:self-end xl:self-auto shrink-0">
                    <span className="hidden text-[10px] text-[var(--color-text-secondary)] font-mono px-2 sm:flex items-center gap-1">
                        <Clock size={11} className="text-[#E8C15A]" /> Time:
                    </span>
                    {(['all', '24h', '7d', '30d', '90d'] as const).map((t) => {
                        const label = t === 'all' ? 'All' : (t === '24h' ? '24h' : (t === '7d' ? '7d' : (t === '30d' ? '30d' : '90d')));
                        const isActive = timeHorizon === t;
                        return (
                            <button
                                key={t}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => setTimeHorizon(t)}
                                className={`min-h-11 min-w-0 flex-1 px-1 py-2 rounded-[9px] text-xs font-mono transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70 sm:min-h-8 sm:flex-none sm:px-2.5 sm:py-1 ${
                                    isActive
                                        ? 'text-[#E8C15A] bg-[#E8C15A]/15 border border-[#E8C15A]/30 font-medium shadow-xs'
                                        : 'text-[var(--color-text-secondary)] hover:text-white border border-transparent'
                                }`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 3. Tab Contents */}

            {/* Tab 1: Overview */}
            {activeTab === 'overview' && (
                <div className="space-y-3">
                    {/* Full-Width Expansive Activity Heatmap in Yellow/Gold */}
                    <ActivityHeatmap90Days data={heatmap_data || []} />

                    {/* Split: Sheet Progress Matrix + Recent Submissions */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                        <div className="min-w-0 lg:col-span-6">
                            <SheetProgressBreakdown sheets={sheet_progress?.filter((s: any) => mainLevel == null || String(s.level_number ?? '') === mainLevel) || []} />
                        </div>
                        <div className="min-w-0 lg:col-span-6">
                            <RecentSubmissionsTable 
                                submissions={filteredSubmissionsList.slice(0, 15)} 
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 2: Full Curriculum Progress Matrix with Minimalist Header & Level Pills */}
            {activeTab === 'progress' && (
                <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] p-4 space-y-3">
                    {/* Minimalist Widget Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[var(--color-line)]">
                        <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg text-[var(--color-text-secondary)] flex items-center justify-center">
                                <BarChart3 size={13} />
                            </div>
                            <h2 className="text-xs font-medium text-white tracking-tight">
                                Curriculum Progress Matrix
                            </h2>
                        </div>

                        {/* Minimalist Controls: Ultra-Thin Level Pills & Search */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1">
                                {(['all', '0', '1', '2', '3'] as const).map((lvl) => {
                                    const label = lvl === 'all' ? 'All' : `Lv ${lvl}`;
                                    const isActive = selectedLevelId === lvl;
                                    return (
                                        <button
                                            key={lvl}
                                            onClick={() => setSelectedLevelId(lvl)}
                                            className={`px-2 py-0.5 rounded-md text-[11px] transition-[color,background-color,border-color,opacity,transform] ${
                                                isActive
                                                    ? 'text-[#E8C15A] bg-[#E8C15A]/10 border border-[#E8C15A]/30 font-medium'
                                                    : 'text-[var(--color-text-secondary)] hover:text-white border border-transparent'
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Minimalist Search Bar */}
                            <div className="relative w-full sm:w-56">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] w-3 h-3" />
                                <input
                                    value={progressSearch}
                                    onChange={(e) => setProgressSearch(e.target.value)}
                                    placeholder="Search sheet or problem..."
                                    className="w-full bg-[var(--color-page)] border border-[var(--color-line)] rounded-lg pl-7 pr-2.5 py-1 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#E8C15A] transition-colors"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        {filteredSheets.length === 0 ? (
                            <div className="text-center py-8 text-xs text-[var(--color-text-secondary)] font-mono">
                                No sheets or problems matched your filter.
                            </div>
                        ) : (
                            filteredSheets.map((sheet: any, index: number) => {
                                const isExpanded = expandedSheetId === (sheet.id || index) || Boolean(progressSearch.trim());
                                const total = sheet.total_problems || 0;
                                const solved = sheet.solved || 0;
                                const attempted = sheet.attempted || 0;
                                const solvedPct = total > 0 ? Math.min(100, Math.max(0, Math.round((solved / total) * 100))) : 0;
                                const attemptedPct = total > 0 ? Math.min(100, Math.max(0, Math.round((attempted / total) * 100))) : 0;

                                return (
                                    <div key={sheet.id || index} className="rounded-[9px] border border-[var(--color-line)] bg-white/[0.04] overflow-hidden transition-[color,background-color,border-color,opacity,transform]">
                                        {/* Sheet Header Row */}
                                        <div 
                                            onClick={() => toggleSheet(sheet.id || index)}
                                            className="p-3 flex flex-wrap items-center justify-between cursor-pointer hover:bg-white/[0.08] active:bg-white/[0.04] transition-colors gap-2"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                {isExpanded ? (
                                                    <ChevronDown size={14} className="text-[#E8C15A] shrink-0" />
                                                ) : (
                                                    <ChevronRight size={14} className="text-[var(--color-text-secondary)] shrink-0" />
                                                )}
                                                <span className="font-medium text-[#E8C15A] text-xs">{sheet.sheet_letter}</span>
                                                <span className="text-white font-medium text-xs truncate">{sheet.name}</span>
                                                <span className="text-[10px] text-[var(--color-text-secondary)] bg-white/[0.04] px-1.5 py-0.2 rounded font-mono">
                                                    {sheet.level_name}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-3 shrink-0">
                                                <div className="text-xs text-[var(--color-text-secondary)]">
                                                    <strong className="text-[#E8C15A] font-medium">{solved}</strong>
                                                    <span>/{total} Solved</span>
                                                </div>
                                                <div className="w-24 h-2 bg-white/[0.08] rounded-full overflow-hidden flex">
                                                    {solvedPct > 0 && (
                                                        <div style={{ width: `${solvedPct}%` }} className="h-full bg-[#E8C15A]" />
                                                    )}
                                                    {attemptedPct > 0 && (
                                                        <div style={{ width: `${attemptedPct}%` }} className="h-full bg-amber-400" />
                                                    )}
                                                </div>
                                                <span className="text-xs font-medium text-white w-8 text-right">
                                                    {solvedPct}%
                                                </span>
                                            </div>
                                        </div>

                                        {/* Expanded Problems Grid (Showing exact situation / verdict for every problem) */}
                                        {isExpanded && sheet.problems && sheet.problems.length > 0 && (
                                            <div className="p-3 bg-black/40 border-t border-[var(--color-line)] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                                {sheet.problems.map((p: any) => (
                                                    <React.Fragment key={p.id}>
                                                        {renderProblemBadge(p)}
                                                    </React.Fragment>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {/* Tab: Self Discipline Study Log */}
            {activeTab === 'discipline' && (
                <div className="space-y-3">
                    {/* Without an account the tracker would load and edit the mentor's own log. */}
                    {profile.user_id ? (
                        <DisciplineTracker 
                            targetUserId={profile.user_id} 
                            isMentorView={true} 
                            traineeName={profile.name} 
                        />
                    ) : (
                        <p className="text-xs text-[var(--color-text-secondary)] p-4">This trainee has not created an account yet, so there is no study log.</p>
                    )}
                </div>
            )}

            {/* Time & Focus: active time per problem and session timeline */}
            {activeTab === 'time' && (
                <ProblemTimeView
                    problems={data.time_on_problems || []}
                    sessions={data.time_sessions || []}
                    timeHorizon={timeHorizon}
                />
            )}

            {/* Sessions: live attendance and recordings watched, then the detail of every recording */}
            {activeTab === 'sessions' && (
                <div className="space-y-6">
                    <AttendanceView attendance={data.attendance || []} watch={data.session_watch || []} />
                    <SessionWatchView rows={data.session_watch || []} />
                </div>
            )}

            {/* Tab 3: Submissions Feed */}
            {activeTab === 'submissions' && (
                <div className="space-y-3">
                    <RecentSubmissionsTable 
                        submissions={filteredSubmissionsList}
                        onLoadMore={loadMoreSubmissions}
                        hasMore={hasMoreSubmissions}
                        loadingMore={loadingMoreSubs}
                    />
                </div>
            )}

            {/* Tab 4: Clean Code Inspector */}
            {activeTab === 'workspace' && (
                <div className="space-y-3">
                    <CodeWorkspaceInspector
                        codeCatalog={filteredCodeCatalog}
                        trainee={{
                            name: profile.name || 'Trainee',
                            studentId: String(profile.student_id || profile.id || ''),
                            handle: profile.codeforces_handle || undefined,
                        }}
                    />
                </div>
            )}

            {/* Tab 5: Warnings & Flags Audit Trail */}
            {activeTab === 'flags' && (
                <div className="space-y-3">
                    <CodeMatchesPanel
                        me={{ userId: profile.user_id, name: profile.name, studentId: profile.student_id || '', group: null }}
                        data={integrity}
                        loading={integrityLoading}
                    />
                </div>
            )}
        </div>
    );
}
