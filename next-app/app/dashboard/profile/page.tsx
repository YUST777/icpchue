import { redirect } from 'next/navigation';

/** The profile is now part of the dashboard home. Old links still work. */
export default function ProfilePage() {
    redirect('/dashboard');
}
