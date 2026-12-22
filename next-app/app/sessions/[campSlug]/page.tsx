import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Play, FileText } from 'lucide-react';
import { camps } from '@/lib/sessionData';
import { Metadata } from 'next';

export async function generateMetadata({ params }: { params: Promise<{ campSlug: string }> }): Promise<Metadata> {
    const { campSlug } = await params;
    const camp = camps.find(c => c.slug === campSlug);

    if (!camp) return { title: 'Camp Not Found' };

    return {
        title: camp.title,
        description: camp.description,
        alternates: {
            canonical: `https://icpchue.com/sessions/${campSlug}`,
        },
        openGraph: {
            title: `${camp.title} | ICPC HUE`,
            description: camp.description,
            images: [camp.image],
        }
    };
}

async function CampSessionsContent({ params }: { params: Promise<{ campSlug: string }> }) {
    const { campSlug } = await params;
    const camp = camps.find(c => c.slug === campSlug);

    if (!camp) {
        notFound();
    }

    return (
        <main className="min-h-screen bg-[var(--color-page)] text-white font-sans px-5 py-6 sm:px-8 sm:py-10">
            <div className="mx-auto max-w-7xl">
                {/* Header */}
                <header className="mb-12 flex items-center justify-between sm:mb-16">
                    <Link href="/sessions" className="inline-flex items-center gap-2 text-[var(--color-text-secondary)] hover:text-white transition group">
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        <span>Back to Sessions</span>
                    </Link>
                </header>

                {/* Hero Section */}
                <div className="mx-auto mb-12 max-w-3xl text-center md:mb-16">
                    <h1 className="mb-5 text-4xl font-medium tracking-tight sm:text-6xl">
                        <span className="text-[#E8C15A]">{camp.title}</span> Sessions
                    </h1>
                    <p className="text-[var(--color-text-secondary)] text-lg">
                        {camp.description}
                    </p>
                </div>

                {/* Sessions Grid */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {camp.sessions.map((session, i) => (
                        <Link
                            key={session.id}
                            href={`/sessions/${camp.slug}/${session.slug}`}
                            className="group relative block overflow-hidden rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] transition-colors hover:border-[#E8C15A]/50"
                        >
                            <div className="aspect-video relative overflow-hidden bg-[var(--color-raised)]">
                                {/* Thumbnail */}
                                {session.thumbnail && (
                                    <Image
                                        src={session.thumbnail}
                                        alt={session.title}
                                        fill
                                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                        loading={i < 3 ? 'eager' : 'lazy'}
                                        fetchPriority={i ? 'auto' : 'high'}
                                        className="object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-300 pointer-events-none"
                                    />
                                )}
                                {/* Fallback pattern if no image */}
                                {!session.thumbnail && (
                                    <div className="absolute inset-0 bg-[var(--color-surface)] opacity-60"></div>
                                )}

                                <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                                    <Play className="h-12 w-12 text-[var(--color-text-secondary)] transition-colors group-hover:text-[#E8C15A]" />
                                </div>
                                <div className="absolute top-4 left-4 z-10">
                                    <span className="rounded-[8px] border border-[#E8C15A]/40 bg-[#E8C15A]/15 px-3 py-1 text-xs font-medium text-[var(--color-accent-hover)]">
                                        Session {session.number}
                                    </span>
                                </div>
                            </div>

                            <div className="p-5 sm:p-6">
                                <h2 className="mb-3 text-xl font-medium text-white transition-colors group-hover:text-[#E8C15A]">
                                    {session.title}
                                </h2>
                                <p className="mb-6 min-h-[40px] line-clamp-2 text-sm leading-6 text-[var(--color-text-secondary)]">
                                    {session.desc || session.description}
                                </p>

                                <div className="flex items-center justify-between pt-4 border-t border-[var(--color-line)]">
                                    <div className="flex gap-4 text-xs text-[var(--color-text-secondary)] font-mono">
                                        <span className="flex items-center gap-1.5">
                                            <Play className="w-3 h-3" /> Video
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <FileText className="w-3 h-3" /> PDF/Notes
                                        </span>
                                    </div>
                                    <span className="flex items-center gap-2 text-sm font-medium text-[#E8C15A] transition-colors group-hover:text-[var(--color-accent-hover)]">
                                        Start Learning <ArrowRight className="w-4 h-4" />
                                    </span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </main>
    );
}

export default function CampSessionsPage(props: { params: Promise<{ campSlug: string }> }) {
    return <CampSessionsContent params={props.params} />;
}
