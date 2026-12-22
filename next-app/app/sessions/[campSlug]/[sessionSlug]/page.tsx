'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Info, Eye } from 'lucide-react';
import { camps } from '@/lib/sessionData';
import { sessionNotes } from '@/lib/content/sessions';
import { getEmbedUrl, getDirectWatchUrl } from '@/lib/video/videoUtils';

function SessionContent() {
    const params = useParams();
    // params can assume string as per Next.js App Router dynamic segments
    const campSlug = params.campSlug as string;
    const sessionSlug = params.sessionSlug as string;

    const [viewCount, setViewCount] = useState<number | null>(null);

    // Find Session
    const camp = camps.find(c => c.slug === campSlug);
    const session = camp?.sessions.find(s => s.slug === sessionSlug || s.number === sessionSlug);
    const Notes = camp && session ? sessionNotes[`${camp.slug}/${session.slug}`] : undefined;

    useEffect(() => {
        if (session) {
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
    }, [campSlug, sessionSlug, session]);

    if (!camp || !session) {
        return (
            <div className="min-h-screen bg-[var(--color-page)] text-white p-8 flex flex-col items-center justify-center">
                <h1 className="text-2xl font-medium mb-4">Session Not Found</h1>
                <Link href="/sessions" className="text-[#E8C15A] hover:underline">Return to Sessions</Link>
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-[var(--color-page)] text-white font-sans">
            <div className="sticky top-0 z-50 border-b border-[var(--color-line)] bg-[var(--color-page)]/95">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
                    <Link href={`/sessions/${campSlug}`} aria-label={`Back to ${camp.title}`} className="flex items-center gap-2 text-[var(--color-text-secondary)] hover:text-white transition">
                        <ArrowLeft className="w-5 h-5" />
                        <span className="hidden sm:inline">Back to {camp.title}</span>
                    </Link>
                    <div className="text-base font-medium sm:text-lg">
                        {/* <span className="text-[var(--color-text-secondary)] mr-2">{camp.title}</span> */}
                        Session <span className="text-[#E8C15A]">{session.displayNumber || session.number}</span>
                    </div>
                    <div className="w-20"></div>
                </div>
            </div>

            <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
                <div className="mb-8 sm:mb-12">
                    <span className="mb-4 inline-block rounded-[8px] border border-[#E8C15A]/25 bg-[#E8C15A]/10 px-3 py-1 text-xs font-medium text-[var(--color-accent-hover)]">{session.tag}</span>
                    <h1 className="mb-4 text-3xl font-medium tracking-tight sm:text-5xl">{session.title}</h1>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <p className="text-lg text-[var(--color-text-secondary)] max-w-2xl">{session.description}</p>
                        {viewCount !== null && (
                            <div className="flex items-center gap-2 self-start rounded-[8px] border border-[var(--color-line)] bg-white/[0.04] px-3 py-1.5 text-[var(--color-text-secondary)] sm:self-auto">
                                <Eye size={16} />
                                <span className="text-sm font-medium">{viewCount} views</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mb-12 sm:mb-16">
                    {session.videoId ? (
                        <div className="aspect-video w-full overflow-hidden rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)]">
                            <iframe
                                title={session.title}
                                loading="lazy"
                                src={getEmbedUrl(session.videoId)}
                                width="100%"
                                height="100%"
                                allow="autoplay; fullscreen"
                                allowFullScreen
                                className="w-full h-full"
                            ></iframe>
                        </div>
                    ) : (
                        <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)]">
                            <div className="text-center px-6">
                                <p className="text-[var(--color-text-secondary)] font-medium text-sm sm:text-base">الفيديو هيكون متاح قريب</p>
                                <p className="text-[var(--color-text-secondary)] text-xs mt-1">Video coming soon</p>
                            </div>
                        </div>
                    )}
                    {session.videoId && (() => {
                        const direct = getDirectWatchUrl(session.videoId);
                        return (
                            <div className="mt-4 px-2">
                                <p className="text-sm text-[var(--color-text-secondary)] flex items-center gap-2">
                                    <Info className="w-4 h-4" />
                                    If video doesn&apos;t load, <a href={direct.url} target="_blank" rel="noopener noreferrer" className="text-[#E8C15A] hover:underline">watch on {direct.platform}</a>
                                </p>
                            </div>
                        );
                    })()}
                </div>

                <div className="flex items-center gap-4 mb-12">
                    <div className="h-px bg-white/[0.08] flex-1"></div>
                    <span className="text-sm text-[var(--color-text-secondary)]">Session notes</span>
                    <div className="h-px bg-white/[0.08] flex-1"></div>
                </div>

                <article className="prose prose-invert prose-lg max-w-none prose-headings:text-white prose-a:text-[#E8C15A] prose-strong:text-white prose-code:text-[#E8C15A] prose-pre:bg-[var(--color-surface)] prose-pre:border prose-pre:border-[var(--color-line)]">
                    {Notes && <Notes />}
                </article>
            </div>
        </main>
    );
}

export default function SessionDetail() {
    return <SessionContent />;
}
