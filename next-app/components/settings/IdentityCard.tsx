'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Field, FormError } from '@/components/auth/AuthPage';
import { clearApiCache } from '@/lib/cache/api-cache';
import { usernameProblem } from '@/lib/auth/online';

interface Saved { username: string; names: string[]; name: string }

/** The username that stands where the student ID was, and the name the others see. */
export default function IdentityCard() {
    const { refreshProfile } = useAuth();
    const [saved, setSaved] = useState<Saved | null>();
    const [username, setUsername] = useState('');
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState<string>();
    const [nameError, setNameError] = useState<string>();

    useEffect(() => {
        let gone = false;
        fetch('/api/user/identity', { credentials: 'include' }).then((res) => (res.ok ? res.json() : null)).catch(() => null)
            .then((data: Saved | null) => { if (gone) return; setSaved(data); if (data) { setUsername(data.username); setName(data.name); } });
        return () => { gone = true; };
    }, []);

    if (saved === undefined) return <section aria-busy="true" className="ui-card h-[300px]" />;
    if (!saved) return <section className="ui-card p-4 sm:p-5"><FormError>Your name did not load. Refresh the page.</FormError></section>;

    const changed = username !== saved.username || name !== saved.name;
    const save = async (e: FormEvent) => {
        e.preventDefault();
        if (busy || !changed) return;
        const problem = username && username !== saved.username ? usernameProblem(username) : null;
        if (problem) return setError(problem);
        setBusy(true);
        setError(undefined);
        setNameError(undefined);
        try {
            const res = await fetch('/api/user/identity', { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, name }) });
            const answer = await res.json().catch(() => null);
            if (!res.ok && answer?.field === 'name') { setNameError(answer.error); setBusy(false); return; }
            if (!res.ok) throw new Error(answer?.error);
            setName(answer.name);
            setSaved({ ...saved, username, name: answer.name });
            setDone(true);
            clearApiCache();
            await refreshProfile();
        } catch (failed) {
            setError((failed as Error).message || 'That was not saved. Try again.');
        }
        setBusy(false);
    };

    return (
        <section id="name" className="ui-card p-4 sm:p-5">
            <h3 className="mb-4 text-lg font-medium text-[var(--color-text)]">{saved.names.length ? 'Name and username' : 'Username'}</h3>
            <form onSubmit={save} noValidate className="space-y-5">
                {saved.names.length > 0 && (
                    <div>
                        <Field label="The name others see" type="text" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={80} error={nameError} value={name}
                            onChange={(e) => { setName(e.target.value); setNameError(undefined); setDone(false); }} />
                        <p className="mt-1.5 text-[13px] leading-5 text-[var(--color-text-secondary)]">Two or three of your names, spelled your way: {saved.names.join(', ')}</p>
                    </div>
                )}
                <div>
                    <Field label="Username" type="text" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={20} placeholder="your_username" className="!pl-9" error={error} value={username}
                        onChange={(e) => { setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')); setError(undefined); setDone(false); }}>
                        <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[var(--color-text-secondary)]">@</span>
                    </Field>
                    <p className="mt-1.5 break-all text-[13px] leading-5 text-[var(--color-text-secondary)]">{username ? `Your profile: icpchue.com/profile/${username}` : 'It replaces the ID on your profile and in its link.'}</p>
                </div>
                <div className="flex items-center gap-4">
                    <button type="submit" disabled={busy || !changed} className="ui-button-primary w-full disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">{busy ? 'Saving' : 'Save'}</button>
                    <span role="status" className="text-sm text-[var(--color-text-secondary)]">{done && !changed ? 'Saved' : ''}</span>
                </div>
            </form>
        </section>
    );
}
