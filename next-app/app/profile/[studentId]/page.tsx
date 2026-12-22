import type { Metadata } from 'next';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import PublicProfileView from '@/components/profile/PublicProfileView';
import RedirectIfSignedIn from '@/components/profile/RedirectIfSignedIn';
import { getPublicProfile } from '@/lib/profile/public-profile';
import { getDisplayName } from '@/lib/utils';

type Props = { params: Promise<{ studentId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { studentId } = await params;
    const result = await getPublicProfile(studentId);
    if (result.status !== 'ok') return { title: 'Profile · ICPC HUE', robots: { index: false } };

    const { profile } = result;
    const name = getDisplayName(profile.name) || 'ICPC HUE member';
    const title = `${name} · ICPC HUE`;
    const description = profile.stats.solved > 0
        ? `${profile.stats.solved} problems solved across ${profile.stats.sheetsStarted} sheets on ICPC HUE.`
        : 'Competitive programming profile on ICPC HUE.';
    return {
        title,
        description,
        openGraph: { title, description, url: `/profile/${profile.studentId}`, siteName: 'ICPC HUE', type: 'profile' },
        twitter: { card: 'summary_large_image', title, description },
    };
}

export default async function PublicProfilePage({ params }: Props) {
    const { studentId } = await params;
    const result = await getPublicProfile(studentId);

    if (result.status !== 'ok') {
        return (
            <div className="min-h-screen bg-[var(--color-page)] flex flex-col items-center justify-center text-white px-6 text-center">
                <Lock className="w-12 h-12 text-[var(--color-text-secondary)] mb-4" />
                <h1 className="text-xl font-medium mb-2">{result.status === 'private' ? 'This profile is private' : 'Profile not found'}</h1>
                <p className="text-sm text-[var(--color-text-secondary)] mb-6">It may be private or the link doesn&apos;t work.</p>
                <Link href="/" className="h-10 px-5 inline-flex items-center bg-[var(--color-action)] text-black text-sm font-medium rounded-[9px] hover:bg-[var(--color-action-hover)]">Go home</Link>
            </div>
        );
    }

    return (
        <main className="ui-compact min-h-screen bg-[var(--color-page)] text-white">
            <RedirectIfSignedIn to={`/dashboard/profile/${studentId}`} />
            <div className="max-w-5xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-6">
                <div className="flex items-center justify-between">
                    <Link href="/" className="text-sm font-medium tracking-tight text-[#E8C15A]">ICPC HUE</Link>
                    <Link href="/register" className="text-sm text-[var(--color-text-secondary)] hover:text-white transition-colors">Join the training →</Link>
                </div>
                <PublicProfileView profile={result.profile} />
            </div>
        </main>
    );
}
