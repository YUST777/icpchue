import { redirect } from 'next/navigation';

/** Self Discipline is switched off for now. The logs are kept, and mentors still read them. */
export default function DisciplinePage() {
    redirect('/dashboard');
}
