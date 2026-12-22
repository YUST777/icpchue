'use client';

import { useState, useEffect, useCallback } from 'react';
import { AlertCircle, ThumbsUp, ThumbsDown, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';

interface SolutionViewProps {
    contestId: string;
    problemId: string;
    sheetSlug?: string;
    levelSlug?: string;
}

interface VideoStats {
    likes: number;
    dislikes: number;
    userRating: number; // 1, -1, or 0
}

export default function SolutionView({ contestId, problemId, sheetSlug, levelSlug }: SolutionViewProps) {
    const [solutionUrl, setSolutionUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Rating state
    const [stats, setStats] = useState<VideoStats>({ likes: 0, dislikes: 0, userRating: 0 });
    const [ratingLoading, setRatingLoading] = useState(false);

    const fetchStats = useCallback(async () => {
        try {
            const res = await fetch(`/api/video/rate?contestId=${contestId}&problemId=${problemId}`);
            if (res.ok) {
                const data = await res.json();
                setStats(data);
            }
        } catch (err) {
            console.error('Error fetching video stats:', err);
        }
    }, [contestId, problemId]);

    useEffect(() => {
        const fetchSolutionUrl = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`/api/curriculum/problem/${levelSlug}/${sheetSlug}/${problemId}`);

                if (!response.ok) {
                    throw new Error('Failed to fetch problem details');
                }

                const data = await response.json();

                if (data.problem?.solutionVideoUrl) {
                    setSolutionUrl(data.problem.solutionVideoUrl);
                    // Fetch stats inline — don't use fetchStats callback to avoid dep issues
                    try {
                        const statsRes = await fetch(`/api/video/rate?contestId=${contestId}&problemId=${problemId}`);
                        if (statsRes.ok) setStats(await statsRes.json());
                    } catch { /* stats are non-critical */ }
                } else {
                    setError('No solution video available for this problem yet.');
                }
            } catch (err) {
                console.error('Error fetching solution:', err);
                setError('Failed to load solution video.');
            } finally {
                setLoading(false);
            }
        };

        if (levelSlug && sheetSlug && problemId) {
            fetchSolutionUrl();
        }
    }, [contestId, problemId, sheetSlug, levelSlug]);

    // Handle Rating click
    const handleRate = async (newRating: number) => {
        if (ratingLoading) return;

        // If clicking the same rating, toggle it off (set 0)
        const finalRating = stats.userRating === newRating ? 0 : newRating;

        setRatingLoading(true);
        try {
            const res = await fetch('/api/video/rate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contestId, problemId, rating: finalRating })
            });

            if (res.ok) {
                const data = await res.json();
                setStats({
                    likes: data.likes,
                    dislikes: data.dislikes,
                    userRating: data.userRating
                });
            }
        } catch (err) {
            console.error('Error updating rating:', err);
        } finally {
            setRatingLoading(false);
        }
    };

    // Extract YouTube or Google Drive video ID and create embed URL
    const getEmbedUrl = (url: string) => {
        if (!url) return '';
        // Handle YouTube URLs (youtu.be, youtube.com/watch, youtube.com/embed)
        const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
        if (ytMatch) {
            return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}`;
        }
        // Handle raw 11-char YouTube ID
        if (/^[\w-]{11}$/.test(url.trim())) {
            return `https://www.youtube-nocookie.com/embed/${url.trim()}`;
        }
        // Handle Google Drive /file/d/ID/... format
        const matchD = url.match(/\/file\/d\/([^\/]+)/);
        if (matchD) {
            return `https://drive.google.com/file/d/${matchD[1]}/preview`;
        }
        // Handle ?id=ID format
        const matchId = url.match(/[?&]id=([^&]+)/);
        if (matchId) {
            return `https://drive.google.com/file/d/${matchId[1]}/preview`;
        }
        // Handle direct ID if the input is a 33-char ID
        if (url.length >= 25 && !url.includes('/')) {
            return `https://drive.google.com/file/d/${url}/preview`;
        }
        return url;
    };

    if (loading) {
        return (
            <div className="flex-1 bg-[var(--color-page)] p-3 sm:p-4 md:p-5 flex flex-col items-center justify-center" role="status" aria-label="Loading solution video">
                <div className="w-full max-w-4xl space-y-6">
                    <div className="aspect-video w-full rounded-[9px] bg-[var(--color-surface)] border border-[var(--color-line)] relative overflow-hidden flex items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-white/[0.04] border border-[var(--color-line)] flex items-center justify-center">
                            <Skeleton className="w-5 h-5 rounded-md" />
                        </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-1">
                        <div className="space-y-2">
                            <Skeleton className="h-3.5 w-48 rounded" />
                            <Skeleton className="h-3 w-32 rounded" />
                        </div>
                        <Skeleton className="h-10 w-40 rounded-[9px]" />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !solutionUrl) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center h-full">
                <AlertCircle className="w-12 h-12 text-[var(--color-text-muted)] mb-4" />
                <h3 className="text-xl font-medium text-white mb-2">No Solution Available</h3>
                <p className="text-[var(--color-text-muted)] text-sm max-w-md">
                    {error || 'The solution video for this problem is not available yet. Check back later!'}
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-[var(--color-surface)]">
            {/* Video Player Area */}
            <div className="flex-1 bg-[var(--color-page)] p-3 sm:p-4 md:p-5 overflow-y-auto custom-scrollbar">
                <div className="min-h-full w-full flex flex-col items-center justify-center py-6">
                    <div className="w-full max-w-4xl space-y-6">
                        {/* Player Frame */}
                        <div className="relative w-full overflow-hidden rounded-[9px] border border-[var(--color-line)] bg-black shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.06),_transparent_55%)] pointer-events-none" />
                            <div className="aspect-video w-full">
                                <iframe
                                    src={getEmbedUrl(solutionUrl)}
                                    className="h-full w-full"
                                    allow="autoplay"
                                    allowFullScreen
                                    title="Solution Video"
                                />
                            </div>
                        </div>

                        {/* Controls & Feedback Row */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-1">
                            {/* Tips */}
                            <div className="flex flex-col gap-1 text-[11px] text-[var(--color-text-secondary)]">
                                <span>Best viewed in full screen for clarity.</span>
                                <span>Quality adapts automatically to your connection.</span>
                            </div>

                            {/* Like / Dislike Buttons */}
                            <div className="flex items-center gap-2 bg-white/[0.04] p-1 rounded-[9px] border border-[var(--color-line)]">
                                <button
                                    onClick={() => handleRate(1)}
                                    disabled={ratingLoading}
                                    className={`group flex items-center gap-2 px-4 py-2 rounded-lg transition-all active:scale-95 ${
                                        stats.userRating === 1 
                                            ? 'bg-[#4ADE80]/20 text-[#4ADE80] border border-[#4ADE80]/30' 
                                            : 'hover:bg-white/[0.08] text-[var(--color-text-muted)] hover:text-white'
                                    }`}
                                >
                                    <ThumbsUp size={16} className={stats.userRating === 1 ? 'fill-[#4ADE80]' : 'group-hover:scale-110 transition-transform'} />
                                    <span className="text-sm font-medium tabular-nums">{stats.likes}</span>
                                </button>

                                <div className="w-px h-6 bg-white/[0.08]" />

                                <button
                                    onClick={() => handleRate(-1)}
                                    disabled={ratingLoading}
                                    className={`group flex items-center gap-2 px-4 py-2 rounded-lg transition-all active:scale-95 ${
                                        stats.userRating === -1 
                                            ? 'bg-[#FF7A66]/20 text-[#FF7A66] border border-[#FF7A66]/30' 
                                            : 'hover:bg-white/[0.08] text-[var(--color-text-muted)] hover:text-white'
                                    }`}
                                >
                                    <ThumbsDown size={16} className={stats.userRating === -1 ? 'fill-[#FF7A66]' : 'group-hover:scale-110 transition-transform'} />
                                    <span className="text-sm font-medium tabular-nums">{stats.dislikes}</span>
                                </button>

                                {ratingLoading && (
                                    <div className="ml-2 pr-2">
                                        <Loader2 size={14} className="animate-spin text-[#E8C15A]" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

