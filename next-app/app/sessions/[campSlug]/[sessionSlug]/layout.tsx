import { camps } from '@/lib/sessionData';
import { Metadata } from 'next';
import React from 'react';

export async function generateMetadata({ params }: { params: Promise<{ campSlug: string, sessionSlug: string }> }): Promise<Metadata> {
    const { campSlug, sessionSlug } = await params;
    const camp = camps.find(c => c.slug === campSlug);
    const session = camp?.sessions.find(s => s.slug === sessionSlug || s.number === sessionSlug);

    if (!session) return { title: 'Session Not Found' };

    const title = `Session ${session.number}: ${session.title}`;
    const description = session.description || session.desc;

    return {
        title,
        description,
        alternates: {
            canonical: `https://icpchue.com/sessions/${campSlug}/${sessionSlug}`,
        },
        openGraph: {
            title: `${title} | ${camp?.title}`,
            description,
            images: [session.thumbnail || camp?.image || ''],
        }
    };
}

export default function SessionLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
