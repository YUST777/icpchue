'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { useStage } from '@/components/sessions/SessionsRoom';
import { useAuth } from '@/contexts/AuthContext';
import { camps } from '@/lib/sessionData';
import { sessionNotes } from '@/lib/content/sessions';
import { getEmbedUrl, getDirectWatchUrl, youTubeId } from '@/lib/video/videoUtils';
import { SessionWatchProvider, TrackedYouTube } from '@/components/sessions/SessionWatch';

function DashboardSessionContent() {
    const params = useParams();
    const router = useRouter();
    const stage = useStage();
    const { isAuthenticated, loading } = useAuth();
    // params can assume string as per Next.js App Router dynamic segments
    const campSlug = params.campSlug as string;
    const sessionSlug = params.sessionSlug as string;

    const [viewCount, setViewCount] = useState<number | null>(null);

    // Find Session
    const camp = camps.find(c => c.slug === campSlug);
    // Find by slug first, then fallback to number (for backward compatibility during transition if needed)
    const session = camp?.sessions.find(s => s.slug === sessionSlug || s.number === sessionSlug);
    const Notes = camp && session ? sessionNotes[`${camp.slug}/${session.slug}`] : undefined;

    useEffect(() => {
        if (!loading) {
            if (!isAuthenticated) {
                router.replace('/login');
            } else if (session) {
                // Fetch/Increment views
                // Use a composite ID: campSlug-sessionNumber (keeping legacy ID for view consistency)
                const entityId = `${campSlug}-${session.number}`;

                const fetchViews = async () => {
                    try {
                        const res = await fetch('/api/views', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                            body: JSON.stringify({
                                entityType: 'session',
                                entityId: entityId
                            })
                        });
                        if (res.ok) {
                            const data = await res.json();
                            setViewCount(data.views);
                        }
                    } catch (err) {
                        console.error('Error fetching views:', err);
                    }
                };
                fetchViews();
            }
        }
    }, [loading, isAuthenticated, router, campSlug, sessionSlug, session]);

    // The room around this page already shows the session's name and picture
    if (loading || !isAuthenticated) return <div role="status" aria-label="Loading session" className="min-h-[40vh]" />;

    if (!camp || !session) {
        return (
            <div className="text-white p-8 flex flex-col items-center justify-center">
                <h1 className="text-2xl font-medium mb-4">Session Not Found</h1>
                <Link href="/dashboard/sessions" className="text-[#E8C15A] hover:underline">Return to Sessions</Link>
            </div>
        );
    }

    const ytId = session.videoId ? youTubeId(session.videoId) : null;
    const direct = session.videoId ? getDirectWatchUrl(session.videoId) : null;

    return (
        <SessionWatchProvider campSlug={camp.slug} sessionSlug={session.slug} videoId={ytId ?? undefined}>
            {stage && createPortal(
                <div className="h-full w-full">
                    {session.videoId && ytId && <TrackedYouTube videoId={ytId} title={session.title} fallbackSrc={getEmbedUrl(session.videoId)} />}
                    {session.videoId && !ytId && <iframe src={getEmbedUrl(session.videoId)} title={session.title} allow="autoplay; fullscreen" allowFullScreen className="h-full w-full" />}
                    {!session.videoId && (
                        <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                            <p className="text-[var(--color-text-secondary)] font-medium text-sm sm:text-base">الفيديو هيكون متاح قريب</p>
                            <p className="text-[var(--color-text-secondary)] text-xs mt-1">Video coming soon</p>
                        </div>
                    )}
                </div>,
                stage,
            )}
            <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 font-sans text-white md:px-8 lg:[zoom:calc(1/var(--zoom))]">
                <p className="max-w-3xl text-base leading-6 text-[var(--color-text-secondary)]">{session.description}</p>
                <p className="mt-3 text-sm text-[var(--color-text-muted)]">
                    {viewCount !== null && `${viewCount} views. `}
                    {direct && <>If the video doesn&apos;t load, <a href={direct.url} target="_blank" rel="noopener noreferrer" className="text-[#E8C15A] underline">watch on {direct.platform}</a>.</>}
                </p>
                {Notes && (
                    <>
                        <h2 className="mt-8 border-t border-[var(--color-line)] pb-8 pt-8 text-2xl font-medium text-white">Session notes</h2>
                        <article className="prose prose-invert prose-lg max-w-none prose-headings:text-white prose-a:text-[#E8C15A] prose-strong:text-white prose-code:text-[#E8C15A] prose-pre:bg-[var(--color-surface)] prose-pre:border prose-pre:border-[var(--color-line)]">
                            <Notes />
                        </article>
                    </>
                )}
            </div>
        </SessionWatchProvider>
    );
}

export default function DashboardSessionDetail() {
    // A fresh start for every session: watch time must never carry over to the next one
    const { campSlug, sessionSlug } = useParams();
    return <DashboardSessionContent key={`${campSlug}/${sessionSlug}`} />;
}
