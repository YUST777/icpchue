'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AuthPage, Field, FormError, Submit } from '@/components/auth/AuthPage';
import { clearApiCache } from '@/lib/cache/api-cache';
import { COUNTRIES } from '@/lib/auth/online';

/** An online member's name and country. Opens after the first Google sign-in, and from the settings. */
export default function WelcomeForm() {
    const { user, profile, refreshProfile } = useAuth();
    const router = useRouter();
    // Undefined until they type, so the saved value shows as soon as it arrives
    const [name, setName] = useState<string>();
    const [country, setCountry] = useState<string>();
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => { if (user && user.online === false) router.replace('/dashboard'); }, [user, router]);

    const save = async (e: FormEvent) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError(null);
        try {
            const res = await fetch('/api/user/online', { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name ?? profile?.name, country: country ?? user?.country }) });
            if (!res.ok) throw new Error((await res.json().catch(() => null))?.error);
            clearApiCache();
            await refreshProfile();
            router.replace('/dashboard');
        } catch (failed) {
            setError((failed as Error).message || 'That was not saved. Try again.');
            setBusy(false);
        }
    };

    return (
        <AuthPage scene={{ name: 'steps', step: 3 }} title="Welcome to ICPC HUE" about="This is what the others see on the leaderboard and in the arena.">
            <form onSubmit={save} noValidate className="space-y-4">
                <FormError>{error}</FormError>
                <Field label="Your name" type="text" autoComplete="name" maxLength={40} value={name ?? profile?.name ?? ''} onChange={(e) => setName(e.target.value)} />
                <div>
                    <label htmlFor="country" className="ui-label !mb-1.5">Country (optional)</label>
                    <div className="relative">
                        <select id="country" autoComplete="country" value={country ?? user?.country ?? ''} onChange={(e) => setCountry(e.target.value)} className="ui-field appearance-none truncate !pr-9">
                            <option value="" className="bg-black">Do not show one</option>
                            {user && COUNTRIES.map((c) => <option key={c.code} value={c.code} className="bg-black">{c.name}</option>)}
                        </select>
                        <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
                    </div>
                    <p className="mt-1.5 text-[13px] text-[var(--color-text-secondary)]">Every problem you solve also counts for your country.</p>
                </div>
                <Submit busy={busy}>Save</Submit>
            </form>
        </AuthPage>
    );
}
