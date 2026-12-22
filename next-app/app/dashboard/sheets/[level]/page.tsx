import { redirect } from 'next/navigation';

/** Levels are a switch on the sheets page now. Old links and the back button still land here. */
export default async function LevelPage(props: { params: Promise<{ level: string }> }) {
    const level = (await props.params).level.match(/^level-([12])$/)?.[1];
    redirect(level ? `/dashboard/sheets?level=${level}` : '/dashboard/sheets');
}
