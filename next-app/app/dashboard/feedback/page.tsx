import Link from 'next/link';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { MOOD_ICON } from '@/components/feedback/moods';
import { requireDashboardRole } from '@/lib/auth/server-guards';
import { shownName, usernameOf } from '@/lib/auth/online';
import { query } from '@/lib/db/db';
import { FEEDBACK_TOPIC, MOODS, MOOD_NAME, type Mood } from '@/lib/feedback';
import { nameOf } from '@/lib/leaderboard/arena';
import { publicStudentId } from '@/lib/leaderboard/cohort';

interface Row { mood: Mood; message: string | null; created_at: Date; name: string | null; username: string | null; public_id: string | null; email: string | null; student_id: string | null }

/** What the members answered in the feedback pop-up. For the owners only. */
export default async function FeedbackPage() {
    await requireDashboardRole(['owner'], '/dashboard/feedback');
    const [{ rows: counts }, { rows }] = await Promise.all([
        query<{ mood: Mood; n: number }>('SELECT mood, COUNT(*)::int AS n FROM feedback WHERE topic = $1 GROUP BY mood', [FEEDBACK_TOPIC]),
        query<Row>(
            `SELECT f.mood, f.message, f.created_at, ${shownName()} AS name, ${usernameOf()} AS username, om.public_id, u.email, a.student_id
               FROM feedback f JOIN users u ON u.id = f.user_id LEFT JOIN applications a ON a.id = u.application_id LEFT JOIN online_members om ON om.user_id = u.id
              WHERE f.topic = $1 AND f.message IS NOT NULL ORDER BY f.created_at DESC LIMIT 500`, [FEEDBACK_TOPIC]),
    ]);
    const all = counts.reduce((sum, c) => sum + c.n, 0);
    return (
        <div className="space-y-6 text-white">
            <PageHeader title="Feedback" subtitle={`${all} ${all === 1 ? 'member' : 'members'} answered about the 2027 update.`} />
            <div className="grid grid-cols-3 gap-3">
                {MOODS.map((mood) => {
                    const Icon = MOOD_ICON[mood], n = counts.find((c) => c.mood === mood)?.n ?? 0;
                    return <div key={mood} className="ui-card p-4 sm:p-5"><p className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]"><Icon size={16} aria-hidden />{MOOD_NAME[mood]}</p><p className="mt-2 text-3xl font-medium tabular-nums">{n}</p></div>;
                })}
            </div>
            {rows.length ? (
                <ul className="ui-card divide-y divide-[var(--color-line)]">
                    {rows.map((r) => {
                        const Icon = MOOD_ICON[r.mood], id = r.username ?? r.public_id ?? publicStudentId(r.email, r.student_id), name = nameOf(r.name);
                        return (
                            <li key={`${id}-${+new Date(r.created_at)}`} className="p-4 sm:p-5">
                                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--color-text-secondary)]"><Icon size={16} role="img" aria-label={MOOD_NAME[r.mood]} />{id ? <Link href={`/dashboard/profile/${id}`} className="font-medium text-white hover:text-[var(--color-accent)]">{name}</Link> : <span className="font-medium text-white">{name}</span>}<time dateTime={new Date(r.created_at).toISOString()}>{new Date(r.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })}</time></p>
                                <p dir="auto" className="mt-2 whitespace-pre-wrap break-words text-base leading-7">{r.message}</p>
                            </li>
                        );
                    })}
                </ul>
            ) : <p className="ui-card p-5 text-[var(--color-text-secondary)]">No messages yet.</p>}
        </div>
    );
}
