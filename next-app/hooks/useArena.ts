'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ArenaState, Move } from '@/lib/leaderboard/arena';

/** The arena. `arena` is undefined while loading and null when it did not load. `move` tells if it worked. */
export function useArena() {
    const [arena, setArena] = useState<ArenaState | null>();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        let gone = false;
        fetch('/api/arena', { credentials: 'include' })
            .then((res) => (res.ok ? res.json() : null))
            .catch(() => null)
            .then((data) => { if (!gone) setArena(data); });
        return () => { gone = true; };
    }, []);
    // The practice fights on a developer's computer last seconds (lib/leaderboard/practice.ts)
    useEffect(() => {
        if (process.env.NODE_ENV !== 'development') return;
        const timer = setInterval(() => { fetch('/api/arena', { credentials: 'include' }).then((res) => (res.ok ? res.json() : null)).then((data) => { if (data) setArena(data); }).catch(() => { /* the next one may work */ }); }, 2000);
        return () => clearInterval(timer);
    }, []);
    const move = useCallback(async (what: Move) => {
        setBusy(true);
        setError('');
        let done = false;
        try {
            const res = await fetch('/api/arena', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(what) });
            const data = await res.json();
            done = res.ok;
            if (res.ok) setArena(data);
            else setError(data.error);
        } catch {
            setError('That did not work. Try again.');
        }
        setBusy(false);
        return done;
    }, []);
    return { arena, move, busy, error, clearError: useCallback(() => setError(''), []) };
}
