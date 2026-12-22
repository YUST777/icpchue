'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { yearLabel } from '@/lib/utils/levels';
import { Search, Users, ShieldAlert, CheckCircle2, Clock, ArrowRight, LayoutGrid, Table, Flame, ChevronDown, X } from 'lucide-react';
import { SiCodeforces } from 'react-icons/si';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/dashboard/PageHeader';

interface TraineeSummary {
    total_trainees: number;
    active_trainees: number;
    stuck_trainees: number;
    flagged_trainees: number;
    inactive_trainees: number;
    level_distribution: {
        level_0: number;
        level_1: number;
        level_2: number;
        level_3: number;
    };
    total_curriculum_problems?: number;
}

/** Link by account id (or application id), never by student ID: a numeric
 *  student ID can equal another user's account id. */
function dossierHref(t: { user_id?: number | string | null; application_id?: number | string | null; id: number | string }) {
    if (t.user_id) return `/dashboard/mentor/${encodeURIComponent(String(t.user_id))}`;
    if (t.application_id) return `/dashboard/mentor/app-${encodeURIComponent(String(t.application_id))}`;
    return `/dashboard/mentor/${encodeURIComponent(String(t.id))}`;
}

interface TraineeItem {
    id: number;
    user_id?: number | null;
    application_id?: number | null;
    training_level?: string | null;
    name: string;
    student_id: string;
    academic_level: string;
    faculty: string;
    email: string;
    phone?: string;
    telegram?: string;
    codeforces_handle?: string;
    total_solved: number;
    total_attempted: number;
    total_submissions: number;
    progress_percentage: number;
    current_streak: number;
    max_streak: number;
    last_active_at?: string | null;
    days_since_active: number;
    flags_count: number;
    is_shadow_banned: boolean;
    is_stuck: boolean;
    is_inactive: boolean;
    status_badge: 'ACTIVE' | 'STUCK' | 'FLAGGED' | 'BANNED' | 'INACTIVE';
    mentor_group?: string | null;
    mentor_name?: string | null;
    /** Code-integrity verdict: same code as other students, AI trap, copy-then-paste. */
    integrity?: 'likely' | 'suspicious' | null;
}

export default function MentorTraineesDirectoryPage() {
    const { user } = useAuth();
    const [trainees, setTrainees] = useState<TraineeItem[]>([]);
    const [summary, setSummary] = useState<TraineeSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(() => {
        if (typeof window !== 'undefined') return sessionStorage.getItem('mentor_filter_search') || '';
        return '';
    });
    const [levelFilter, setLevelFilter] = useState(() => {
        if (typeof window !== 'undefined') return sessionStorage.getItem('mentor_filter_level') || 'all';
        return 'all';
    });
    const [statusFilter, setStatusFilter] = useState<'all' | 'flagged' | 'inactive' | 'active' | 'stuck'>(() => {
        if (typeof window !== 'undefined') {
            const s = sessionStorage.getItem('mentor_filter_status');
            if (s === 'all' || s === 'flagged' || s === 'inactive' || s === 'active' || s === 'stuck') return s;
        }
        return 'all';
    });
    const [timeRange, setTimeRange] = useState('all');
    const [sortBy, setSortBy] = useState<'solves_desc' | 'recent_active' | 'oldest_active' | 'streak_desc' | 'name_asc'>('solves_desc');
    const [viewMode, setViewMode] = useState<'grid' | 'table'>(() => {
        if (typeof window !== 'undefined') {
            const v = sessionStorage.getItem('mentor_view_mode');
            if (v === 'grid' || v === 'table') return v;
        }
        return 'grid';
    });
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [loadError, setLoadError] = useState<string | null>(null);
    // Owners/instructors only: Mentor 1..7, to see one mentor's group.
    const [mentorGroups, setMentorGroups] = useState<{ name: string; mentorName: string | null; trainees: number }[] | null>(null);
    const [mentorFilter, setMentorFilter] = useState('');
    const hasActiveFilters = Boolean(search.trim()) || levelFilter !== 'all' || statusFilter !== 'all' || timeRange !== 'all' || mentorFilter !== '';
    const filtersReady = summary !== null || loadError !== null;

    const resetFilters = () => {
        setSearch('');
        setLevelFilter('all');
        setStatusFilter('all');
        setTimeRange('all');
        setMentorFilter('');
        setPage(1);
    };

    useEffect(() => {
        if (typeof window === 'undefined') return;
        try {
            sessionStorage.setItem('mentor_filter_search', search);
            sessionStorage.setItem('mentor_filter_level', levelFilter);
            sessionStorage.setItem('mentor_filter_status', statusFilter);
            sessionStorage.setItem('mentor_view_mode', viewMode);
        } catch {}
    }, [search, levelFilter, statusFilter, viewMode]);

    const abortControllerRef = useRef<AbortController | null>(null);

    const fetchTrainees = async () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        const controller = new AbortController();
        abortControllerRef.current = controller;

        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (search.trim()) params.set('search', search.trim());
            if (levelFilter !== 'all') params.set('level', levelFilter);
            if (statusFilter !== 'all') params.set('status', statusFilter);
            if (timeRange !== 'all') params.set('timeRange', timeRange);
            if (sortBy) params.set('sortBy', sortBy);
            if (mentorFilter) params.set('mentor', mentorFilter);
            params.set('page', String(page));
            params.set('limit', '30');

            const res = await fetch(`/api/mentor/trainees?${params.toString()}`, {
                signal: controller.signal
            });
            if (res.ok) {
                const data = await res.json();
                setTrainees(data.trainees || []);
                setSummary(data.summary || null);
                setMentorGroups(data.mentor_groups || null);
                setTotalPages(data.pagination?.total_pages || 1);
                setTotalItems(data.pagination?.total_items || 0);
                setLoadError(null);
            } else if (res.status === 401 || res.status === 403) {
                setLoadError('You do not have mentor access.');
            } else {
                setLoadError('Could not load trainees. Please try again.');
            }
        } catch (err: any) {
            if (err.name === 'AbortError') return;
            console.error('Failed to fetch trainees:', err);
            setLoadError('Network error while loading trainees.');
        } finally {
            // An aborted request must not end the loading state of the newer one.
            if (!controller.signal.aborted) setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchTrainees();
        }, 200);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search, levelFilter, statusFilter, timeRange, sortBy, mentorFilter, page]);

    // Any filter change starts again from the first page.
    useEffect(() => {
        setPage(1);
    }, [search, levelFilter, statusFilter, timeRange, sortBy, mentorFilter]);

    const formatLastActive = (isoStr?: string | null) => {
        if (!isoStr) return 'Never';
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return 'Never';
        const diffMs = Date.now() - d.getTime();
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        if (diffHours < 1) return 'Just now';
        if (diffHours < 24) return `${diffHours}h ago`;
        const diffDays = Math.floor(diffHours / 24);
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    return (
        <div className="min-w-0 space-y-3 animate-fade-in text-white pb-12 lg:space-y-6">
            {/* 1. Header */}
            <PageHeader title="Mentor command center" subtitle="Live analytics and individual curriculum tracking for your trainees." action={user?.role === 'owner' ? <Link href="/dashboard/feedback" className="ui-button-secondary">Member feedback</Link> : undefined} />

            {/* Owners/instructors: pick a mentor to see the group they mentor */}
            {mentorGroups && mentorGroups.length > 0 && (
                <div>
                    <div className="relative lg:hidden">
                        <label htmlFor="mentor-group" className="sr-only">Mentor group</label>
                        <select
                            id="mentor-group"
                            value={mentorFilter}
                            onChange={(event) => event.target.value ? setMentorFilter(event.target.value) : resetFilters()}
                            className="min-h-11 w-full min-w-0 appearance-none rounded-[9px] border border-[var(--color-line)] bg-[var(--color-surface)] px-3 pr-10 text-base text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70"
                        >
                            <option value="">All trainees · All mentors</option>
                            {mentorGroups.map((group) => (
                                <option key={group.name} value={group.name} disabled={group.trainees === 0}>
                                    {group.name}{group.mentorName ? ` · ${group.mentorName}` : ''} ({group.trainees})
                                </option>
                            ))}
                        </select>
                        <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
                    </div>
                    <div className="hidden flex-wrap items-center gap-2 lg:flex">
                    <button
                        type="button"
                        aria-pressed={!hasActiveFilters}
                        onClick={resetFilters}
                        className={`px-3 py-1.5 rounded-[9px] text-xs font-medium border transition-colors ${
                            !hasActiveFilters
                                ? 'bg-[#E8C15A]/15 text-[#E8C15A] border-[#E8C15A]/30'
                                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-line)] hover:text-white'
                        }`}
                    >
                        All trainees
                    </button>
                    {mentorGroups.map((g) => (
                        <button
                            key={g.name}
                            onClick={() => setMentorFilter(g.name)}
                            disabled={g.trainees === 0}
                            title={g.trainees === 0 ? 'No trainees assigned yet' : undefined}
                            className={`px-3 py-1.5 rounded-[9px] text-xs font-medium border transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                                mentorFilter === g.name
                                    ? 'bg-[#E8C15A]/15 text-[#E8C15A] border-[#E8C15A]/30'
                                    : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-line)] hover:text-white'
                            }`}
                        >
                            {g.name}{g.mentorName ? ` · ${g.mentorName}` : ''}
                            <span className="ml-1.5 text-[var(--color-text-secondary)]">{g.trainees}</span>
                        </button>
                    ))}
                    </div>
                </div>
            )}

            {/* 2. Top Summary KPI Cards */}
            {summary && (
                <div className="grid grid-cols-4 !gap-2 lg:!gap-3">
                    <button
                        type="button"
                        aria-pressed={statusFilter === 'all'}
                        onClick={() => setStatusFilter('all')}
                        className={`min-w-0 p-2 lg:p-4 rounded-[9px] lg:rounded-[12px] border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70 ${
                            statusFilter === 'all'
                                ? 'bg-[#E8C15A]/10 border-[#E8C15A]/30 text-white'
                                : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-white/[0.08]'
                        }`}
                    >
                        <span className="text-xs lg:text-[10px] font-medium text-[var(--color-text-secondary)] block"><span className="lg:hidden">Total</span><span className="hidden lg:inline">Total Trainees</span></span>
                        <span className="text-xl lg:text-2xl font-medium text-white mt-1 block">{summary.total_trainees}</span>
                        <span className="hidden lg:block text-[11px] text-[var(--color-text-secondary)] font-mono mt-0.5">All Cohorts</span>
                    </button>

                    <button
                        type="button"
                        aria-pressed={statusFilter === 'active'}
                        onClick={() => setStatusFilter('active')}
                        className={`min-w-0 p-2 lg:p-4 rounded-[9px] lg:rounded-[12px] border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70 ${
                            statusFilter === 'active'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                                : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-white/[0.08]'
                        }`}
                    >
                        <span className="text-xs lg:text-[10px] font-medium text-emerald-400/80 block"><span className="lg:hidden">Active</span><span className="hidden lg:inline">Active & Steady</span></span>
                        <span className="text-xl lg:text-2xl font-medium text-emerald-400 mt-1 block">{summary.active_trainees}</span>
                        <span className="hidden lg:block text-[11px] text-emerald-400/60 font-mono mt-0.5">Active this week</span>
                    </button>

                    <button
                        type="button"
                        aria-pressed={statusFilter === 'inactive'}
                        onClick={() => setStatusFilter('inactive')}
                        className={`min-w-0 p-2 lg:p-4 rounded-[9px] lg:rounded-[12px] border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70 ${
                            statusFilter === 'inactive'
                                ? 'bg-amber-500/10 border-amber-500/30 text-white'
                                : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-white/[0.08]'
                        }`}
                    >
                        <span className="text-xs lg:text-[10px] font-medium text-amber-400/80 block">Inactive</span>
                        <span className="text-xl lg:text-2xl font-medium text-amber-400 mt-1 block">{summary.inactive_trainees}</span>
                        <span className="hidden lg:block text-[11px] text-amber-400/60 font-mono mt-0.5">&gt; 7 days absent</span>
                    </button>

                    <button
                        type="button"
                        aria-pressed={statusFilter === 'flagged'}
                        onClick={() => setStatusFilter('flagged')}
                        className={`min-w-0 p-2 lg:p-4 rounded-[9px] lg:rounded-[12px] border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70 ${
                            statusFilter === 'flagged'
                                ? 'bg-red-500/10 border-red-500/30 text-white'
                                : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-white/[0.08]'
                        }`}
                    >
                        <span className="text-xs lg:text-[10px] font-medium text-red-400/80 block"><span className="lg:hidden">Flags</span><span className="hidden lg:inline">Integrity Flags</span></span>
                        <span className="text-xl lg:text-2xl font-medium text-[#FF7A66] mt-1 block">{summary.flagged_trainees}</span>
                        <span className="hidden lg:block text-[11px] text-red-400/60 font-mono mt-0.5">Audit required</span>
                    </button>
                </div>
            )}

            {/* 3. Search & Filters Bar */}
            <div className={`${loading && !summary ? 'invisible' : ''} min-w-0 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] p-3 sm:p-4 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-2 sm:gap-3 shadow-md`}>
                {/* Search */}
                <div className="relative min-w-0 flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] w-4 h-4" />
                    <input
                        type="text"
                        aria-label="Search trainees"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search trainees..."
                        className="min-h-11 w-full min-w-0 bg-[var(--color-page)] border border-[var(--color-line)] rounded-[9px] pl-9 pr-12 py-2 text-base sm:text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#E8C15A] transition-colors sm:min-h-10"
                    />
                    {filtersReady && search && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => { setSearch(''); setPage(1); }}
                            className="absolute right-0 top-1/2 flex h-11 w-11 min-w-0 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--color-text-secondary)] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70 sm:right-1 sm:h-9 sm:w-9"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                {/* Filter Controls */}
                <div className="grid min-w-0 grid-cols-2 items-center !gap-2 lg:flex lg:flex-wrap">
                    {/* Level Filter */}
                    <div className="relative min-w-0">
                        <select
                            aria-label="Training level"
                            value={levelFilter}
                            onChange={(e) => setLevelFilter(e.target.value)}
                            className="min-h-11 w-full min-w-0 max-w-full bg-[var(--color-page)] border border-[var(--color-line)] text-white text-base sm:text-xs rounded-[9px] px-3 py-2 pr-8 appearance-none focus:outline-none focus:border-[#E8C15A] cursor-pointer sm:min-h-10"
                        >
                            <option value="all">All Levels</option>
                            <option value="Level 0">Level 0 (Intro)</option>
                            <option value="Level 1">Level 1 (Newcomers)</option>
                            <option value="Level 2">Level 2 (Intermediate)</option>
                            <option value="Level 3">Level 3 (Advanced)</option>
                        </select>
                        <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] pointer-events-none" />
                    </div>

                    {/* Time Window Filter */}
                    <div className="relative min-w-0">
                        <select
                            aria-label="Activity time range"
                            value={timeRange}
                            onChange={(e) => setTimeRange(e.target.value)}
                            className="min-h-11 w-full min-w-0 max-w-full bg-[var(--color-page)] border border-[var(--color-line)] text-white text-base sm:text-xs rounded-[9px] px-3 py-2 pr-8 appearance-none focus:outline-none focus:border-[#E8C15A] cursor-pointer sm:min-h-10"
                        >
                            <option value="all">All Time</option>
                            <option value="24h">Active (Last 24h)</option>
                            <option value="3d">Active (Last 3 Days)</option>
                            <option value="7d">Active (Last 7 Days)</option>
                            <option value="30d">Active (Last 30 Days)</option>
                            <option value="inactive_7d">Inactive (&gt; 7 Days)</option>
                            <option value="inactive_14d">Inactive (&gt; 14 Days)</option>
                            <option value="inactive_30d">Inactive (&gt; 30 Days)</option>
                        </select>
                        <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] pointer-events-none" />
                    </div>

                    {/* Sort By */}
                    <div className="relative col-span-2 min-w-0">
                        <select
                            aria-label="Sort trainees"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as any)}
                            className="min-h-11 w-full min-w-0 max-w-full bg-[var(--color-page)] border border-[var(--color-line)] text-white text-base sm:text-xs rounded-[9px] px-3 py-2 pr-8 appearance-none focus:outline-none focus:border-[#E8C15A] cursor-pointer sm:min-h-10"
                        >
                            <option value="solves_desc">Most Solved</option>
                            <option value="recent_active">Recently Active</option>
                            <option value="oldest_active">Least Active (Slipping)</option>
                            <option value="streak_desc">Highest Streak</option>
                            <option value="name_asc">Name (A-Z)</option>
                        </select>
                        <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] pointer-events-none" />
                    </div>

                    {/* View Switcher */}
                    {filtersReady && (
                    <div className="hidden lg:flex items-center bg-[var(--color-page)] p-0.5 rounded-[9px] border border-[var(--color-line)] shrink-0">
                        <button
                            type="button"
                            aria-label="Grid view"
                            aria-pressed={viewMode === 'grid'}
                            onClick={() => setViewMode('grid')}
                            className={`min-h-10 min-w-10 h-10 w-10 shrink-0 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                viewMode === 'grid'
                                    ? 'bg-[#E8C15A]/15 text-[#E8C15A] border border-[#E8C15A]/30 shadow-xs'
                                    : 'text-[var(--color-text-secondary)] hover:text-white border border-transparent'
                            }`}
                            title="Grid View"
                        >
                            <LayoutGrid size={16} className="shrink-0" />
                        </button>
                        <button
                            type="button"
                            aria-label="Table view"
                            aria-pressed={viewMode === 'table'}
                            onClick={() => setViewMode('table')}
                            className={`min-h-10 min-w-10 h-10 w-10 shrink-0 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                viewMode === 'table'
                                    ? 'bg-[#E8C15A]/15 text-[#E8C15A] border border-[#E8C15A]/30 shadow-xs'
                                    : 'text-[var(--color-text-secondary)] hover:text-white border border-transparent'
                            }`}
                            title="Table View"
                        >
                            <Table size={16} className="shrink-0" />
                        </button>
                    </div>
                    )}
                </div>
            </div>

            <div className={`flex min-w-0 flex-wrap items-center justify-between gap-2 ${filtersReady && hasActiveFilters ? 'rounded-[9px] border border-[var(--color-line)] bg-white/[0.04] px-3 py-2' : 'px-1 py-1'}`}>
                <div role="status" aria-live="polite" className="min-w-0 space-y-1 text-xs">
                    <p className="font-medium text-white">
                        {loading ? 'Loading trainees…' : hasActiveFilters
                            ? `${totalItems} matching trainee${totalItems === 1 ? '' : 's'}`
                            : `${totalItems} trainees in the directory`}
                    </p>
                    {filtersReady && hasActiveFilters && (
                        <p className="break-words text-[var(--color-text-secondary)]">
                            Filters are active{search.trim() ? ` · Search: “${search.trim()}”` : ''}. Show all trainees to reset them.
                        </p>
                    )}
                </div>
                {filtersReady && hasActiveFilters && (
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="min-h-11 shrink-0 rounded-[9px] border border-[#E8C15A]/25 bg-[#E8C15A]/10 px-4 py-2 text-xs font-medium text-[#E8C15A] transition-colors hover:bg-[#E8C15A]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70"
                    >
                        Show all trainees
                    </button>
                )}
            </div>

            {/* 4. Trainees List */}
            {loadError && !loading && (
                <div role="alert" className="p-3 rounded-[9px] bg-red-500/10 border border-red-500/20 text-red-400 text-xs">{loadError}</div>
            )}

            {loading ? (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] !gap-3 sm:!gap-4">
                    {[1, 2, 3, 4, 5, 6].map(i => (
                        <TraineeCardSkeleton key={i} />
                    ))}
                </div>
            ) : trainees.length === 0 ? (
                <div className="text-center py-16 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] text-[var(--color-text-secondary)]">
                    <Users size={32} className="mx-auto text-[var(--color-text-secondary)] mb-2" />
                    <p className="text-base font-medium text-white">No trainees found</p>
                    <p className="text-xs">Try adjusting your search query or status filter.</p>
                </div>
            ) : (
                <>
                {/* Narrow screens always use cards, including with a saved desktop table view. */}
                <div className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] !gap-3 sm:!gap-4 ${viewMode === 'table' ? 'lg:hidden' : ''}`}>
                    {trainees.map((t) => (
                        <Link
                            key={t.id}
                            href={dossierHref(t)}
                            className="min-w-0 bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[#E8C15A]/40 rounded-[12px] p-3 sm:p-5 transition-[color,background-color,border-color,opacity,transform] duration-200 group flex flex-col justify-between hover:bg-white/[0.08] shadow-md hover:shadow-xl"
                        >
                            <div>
                                {/* Top Badges */}
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-2 sm:mb-3">
                                    <div className="flex min-w-0 items-center gap-1.5 flex-wrap">
                                        <span className="text-[11px] font-medium text-[var(--color-text-secondary)] px-2.5 py-0.5 rounded-full bg-white/[0.08]">
                                            {yearLabel(t.academic_level)}{t.training_level != null ? ` · Lv ${t.training_level}` : ''}
                                        </span>
                                        {t.mentor_group && (
                                            <span className="text-[10px] font-medium text-[var(--color-text-secondary)] bg-white/[0.04] px-2 py-0.5 rounded-md border border-[var(--color-line)]">
                                                {t.mentor_group}
                                            </span>
                                        )}
                                    </div>

                                    {t.integrity ? (
                                        <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${t.integrity === 'likely' ? 'text-red-400 bg-red-500/10 border-red-500/20' : 'text-amber-400 bg-amber-500/10 border-amber-500/20'}`}>
                                            <ShieldAlert size={11} /> {t.integrity === 'likely' ? 'Likely cheated' : 'Suspicious code'}
                                        </span>
                                    ) : t.flags_count > 0 || t.is_shadow_banned ? (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                                            <ShieldAlert size={11} /> {t.flags_count ? `${t.flags_count} Flags` : 'Shadow Banned'}
                                        </span>
                                    ) : t.is_inactive ? (
                                        <span className="text-[10px] font-medium text-amber-400/80 bg-amber-500/10 px-2 py-0.5 rounded-full">
                                            Inactive
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--color-text-secondary)] bg-white/[0.08] px-2 py-0.5 rounded-full">
                                            <CheckCircle2 size={10} /> Active
                                        </span>
                                    )}
                                </div>

                                {/* Identity */}
                                <div>
                                    <h3 dir="auto" className="!text-base !leading-snug font-medium text-white group-hover:text-[#E8C15A] transition-colors break-words">
                                        {t.name}
                                    </h3>
                                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--color-text-secondary)] font-mono mt-1">
                                        <span className="break-all">{t.student_id}</span>
                                        {t.codeforces_handle && (
                                            <span className="flex min-w-0 max-w-full items-center gap-1 text-[var(--color-text-secondary)]">
                                                <span aria-hidden="true">·</span><SiCodeforces aria-hidden role={undefined} className="shrink-0 text-[#FF7A66]" size={10} /><span className="truncate">{t.codeforces_handle}</span>
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-[var(--color-text-secondary)] truncate mt-1">{t.faculty}</p>
                                </div>

                                {/* Progress Bar */}
                                <div className="mt-3 sm:mt-4 space-y-1.5">
                                    <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-xs font-mono">
                                        <span className="text-[var(--color-text-secondary)]"><span className="sm:hidden">Progress</span><span className="hidden sm:inline">Curriculum Progress</span></span>
                                        <span className="font-medium text-[#E8C15A]">{t.total_solved} Solved</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
                                        <div 
                                            style={{ width: `${summary?.total_curriculum_problems ? Math.min(100, Math.round((t.total_solved / summary.total_curriculum_problems) * 100)) : 0}%` }} 
                                            className="h-full bg-[#E8C15A] rounded-full"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Card Footer */}
                            <div className="mt-3 pt-2 sm:mt-5 sm:pt-3 border-t border-[var(--color-line)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
                                <div className="flex items-center gap-1">
                                    <Clock size={11} />
                                    <span>Active {formatLastActive(t.last_active_at)}</span>
                                </div>
                                <div className="flex items-center gap-1 text-[#E8C15A] font-medium group-hover:translate-x-0.5 transition-transform">
                                    <span>Open Dossier</span>
                                    <ArrowRight size={12} />
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
                {viewMode === 'table' && (
                <div className="hidden min-w-0 lg:block bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] overflow-hidden shadow-md">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="border-b border-[var(--color-line)] bg-white/[0.04] text-[var(--color-text-secondary)] text-[10px] font-medium">
                                    <th className="py-3 px-4">Trainee</th>
                                    <th className="py-3 px-4">Level</th>
                                    <th className="py-3 px-4">Group</th>
                                    <th className="py-3 px-4">Codeforces</th>
                                    <th className="py-3 px-4 text-center">Solved</th>
                                    <th className="py-3 px-4 text-center">Streak</th>
                                    <th className="py-3 px-4">Last Active</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.04]">
                                {trainees.map((t) => (
                                    <tr 
                                        key={t.id}
                                        className="hover:bg-white/[0.08] transition-colors group"
                                    >
                                        <td className="py-3 px-4">
                                            <div className="font-medium text-white group-hover:text-[#E8C15A] transition-colors">
                                                {t.name}
                                            </div>
                                            <div className="text-[11px] font-mono text-[var(--color-text-secondary)]">{t.student_id}</div>
                                        </td>
                                        <td className="py-3 px-4 text-[var(--color-text-secondary)]">
                                            <span className="px-2 py-0.5 rounded-full bg-white/[0.04] border border-[var(--color-line)] text-[10px]">
                                                {yearLabel(t.academic_level)}{t.training_level != null ? ` · Training Lv ${t.training_level}` : ''}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[11px] font-medium text-white">{t.mentor_group || '-'}</span>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 font-mono text-[var(--color-text-secondary)]">
                                            {t.codeforces_handle ? (
                                                <span className="flex items-center gap-1.5">
                                                    <SiCodeforces aria-hidden role={undefined} className="text-red-400" size={11} />
                                                    {t.codeforces_handle}
                                                </span>
                                            ) : '-'}
                                        </td>
                                        <td className="py-3 px-4 text-center font-mono font-medium text-[#E8C15A]">
                                            {t.total_solved}
                                        </td>
                                        <td className="py-3 px-4 text-center font-mono text-white">
                                            {t.current_streak > 0 ? (
                                                <span className="flex items-center justify-center gap-1 text-[#E8C15A]">
                                                    <Flame size={12} /> {t.current_streak}d
                                                </span>
                                            ) : '-'}
                                        </td>
                                        <td className="py-3 px-4 text-[var(--color-text-secondary)] text-[11px] font-mono">
                                            {formatLastActive(t.last_active_at)}
                                        </td>
                                        <td className="py-3 px-4">
                                            {t.integrity ? (
                                                <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${t.integrity === 'likely' ? 'text-red-400 bg-red-500/10 border-red-500/20' : 'text-amber-400 bg-amber-500/10 border-amber-500/20'}`}>
                                                    <ShieldAlert size={10} /> {t.integrity === 'likely' ? 'Likely cheated' : 'Suspicious code'}
                                                </span>
                                            ) : t.flags_count > 0 || t.is_shadow_banned ? (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                                                    <ShieldAlert size={10} /> {t.flags_count ? `${t.flags_count} Flags` : 'Banned'}
                                                </span>
                                            ) : t.is_inactive ? (
                                                <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                                                    Inactive
                                                </span>
                                            ) : (
                                                <span className="text-[10px] text-[var(--color-text-secondary)] bg-white/[0.08] px-2 py-0.5 rounded-full">
                                                    Active
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <Link
                                                href={dossierHref(t)}
                                                className="inline-flex items-center gap-1 px-3 py-1 bg-white/[0.04] hover:bg-[#E8C15A] text-white hover:text-black font-medium rounded-lg text-xs transition-colors"
                                            >
                                                <span>Inspect</span>
                                                <ArrowRight size={11} />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                )}
                </>
            )}

            {!loading && totalPages > 1 && (
                <nav aria-label="Trainee pages" className="flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--color-text-secondary)]">
                    <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="min-h-11 px-4 py-2 rounded-lg border border-[var(--color-line)] disabled:opacity-30 hover:border-[#E8C15A]/40">Previous</button>
                    <span className="order-first w-full text-center sm:order-none sm:w-auto">Page {page} of {totalPages} · {totalItems} trainees</span>
                    <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="min-h-11 px-4 py-2 rounded-lg border border-[var(--color-line)] disabled:opacity-30 hover:border-[#E8C15A]/40">Next</button>
                </nav>
            )}
        </div>
    );
}

function TraineeCardSkeleton() {
    return (
        <div className="min-w-0 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] p-3 sm:p-5 flex flex-col justify-between min-h-[192px]">
            <div>
                {/* Header: avatar + pills */}
                <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                        <Skeleton className="w-9 h-9 rounded-full shrink-0" />
                        <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                    <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                {/* Identity */}
                <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36 rounded" />
                    <Skeleton className="h-3 w-28 rounded" />
                    <Skeleton className="h-2.5 w-24 rounded" />
                </div>
                {/* Progress */}
                <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between">
                        <Skeleton className="h-3 w-28 rounded" />
                        <Skeleton className="h-3 w-16 rounded" />
                    </div>
                    <Skeleton className="h-1.5 w-full rounded-full" />
                </div>
            </div>
            {/* Footer */}
            <div className="mt-3 pt-2 sm:mt-5 sm:pt-3 border-t border-[var(--color-line)] flex items-center justify-between gap-2">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-3 w-24 rounded" />
            </div>
        </div>
    );
}
