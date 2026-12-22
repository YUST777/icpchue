import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { isOnlineMember } from '@/lib/auth/server-guards';
import { camps, CURRENT_SEASON } from '@/lib/sessionData';

/** Online members have the lessons of this season only. */
export default async function CampLayout({ children, params }: { children: ReactNode; params: Promise<{ campSlug: string }> }) {
    const { campSlug } = await params;
    const camp = camps.find((c) => c.slug === campSlug);
    if (camp && camp.season !== CURRENT_SEASON && await isOnlineMember()) redirect('/dashboard/sessions');
    return children;
}
