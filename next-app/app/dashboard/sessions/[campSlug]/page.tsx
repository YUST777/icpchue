import { notFound, redirect } from 'next/navigation';
import { camps, CURRENT_SEASON } from '@/lib/sessionData';

/** A camp has no page of its own any more. Old links and the back button still land here. */
export default async function CampPage(props: { params: Promise<{ campSlug: string }> }) {
    const { campSlug } = await props.params;
    const camp = camps.find((c) => c.slug === campSlug);
    if (!camp) notFound();
    redirect(camp.season === CURRENT_SEASON ? '/dashboard/sessions' : `/dashboard/sessions?season=${camp.season}`);
}
