'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Folder } from 'lucide-react';
import { camps } from '@/lib/sessionData';

function SessionLibraryContent() {
    return (
        <main dir="ltr" className="min-h-screen bg-[var(--color-page)] text-white font-sans px-5 py-6 sm:px-8 sm:py-10">
            <div className="mx-auto max-w-7xl">
                {/* Header */}
                <header className="mb-12 flex items-center justify-between sm:mb-16">
                    <Link href="/" className="inline-flex items-center gap-2 text-[var(--color-text-secondary)] hover:text-white transition group">
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        <span>Back to Home</span>
                    </Link>
                </header>

                {/* Hero Section */}
                <div className="mx-auto mb-12 max-w-3xl text-center md:mb-16">
                    <h1 className="mb-5 text-4xl font-medium tracking-tight sm:text-6xl">
                        Training <span className="text-[#E8C15A]">Sessions</span>
                    </h1>
                </div>

                {/* Folder View */}
                <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {camps.filter(camp => camp.publicVisible !== false).map((group, i) => (
                        <Link
                            key={group.slug}
                            href={`/sessions/${group.slug}`}
                            className="group relative block w-full overflow-hidden rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] text-left transition-colors hover:border-[#E8C15A]/50"
                        >
                            <div className="aspect-video relative overflow-hidden bg-[var(--color-raised)]">
                                {group.image && (
                                    <Image
                                        src={group.image}
                                        alt={group.title}
                                        fill
                                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                        loading={i < 3 ? 'eager' : 'lazy'}
                                        fetchPriority={i ? 'auto' : 'high'}
                                        className="object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-300 pointer-events-none"
                                    />
                                )}
                                <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                                    <Folder className="h-12 w-12 text-[var(--color-text-secondary)] transition-colors group-hover:text-[#E8C15A]" />
                                </div>
                            </div>

                            <div className="p-5 sm:p-6">
                                <h2 className="mb-3 text-xl font-medium text-white transition-colors group-hover:text-[#E8C15A]">
                                    {group.title}
                                </h2>
                                <p className="mb-6 min-h-[40px] line-clamp-2 text-sm leading-6 text-[var(--color-text-secondary)]">
                                    {group.description}
                                </p>
                                <div className="flex items-center justify-between pt-4 border-t border-[var(--color-line)]">
                                    <div className="flex gap-4 text-xs text-[var(--color-text-secondary)] font-mono">
                                        <span className="flex items-center gap-1.5">
                                            {group.sessions.length} Session{group.sessions.length !== 1 ? 's' : ''}
                                        </span>
                                    </div>
                                    <span className="flex items-center gap-2 text-sm font-medium text-[#E8C15A] transition-colors group-hover:text-[var(--color-accent-hover)]">
                                        Open Folder <ArrowRight className="w-4 h-4" />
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

export default function SessionLibrary() {
    return <SessionLibraryContent />;
}
