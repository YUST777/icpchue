'use client';

import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';

/** Everything a member can pick for their character and room. The first choice of each part is the default. */
export const ROOM = {
    colour: { label: 'Colour', options: { gold: 'Gold', blue: 'Blue', silver: 'Silver', bronze: 'Bronze' } },
    look: { label: 'Hair', options: { plain: 'None', short: 'Short', long: 'Long', hijab: 'Hijab' } },
    hat: { label: 'Hat', options: { none: 'None', cap: 'Cap', cowboy: 'Cowboy hat', crown: 'Crown', headphones: 'Headphones', graduate: 'Graduate' } },
    wall: { label: 'Wall', options: { window: 'Window', poster: 'HUE poster', trophies: 'Trophies' } },
    desk: { label: 'Desk', options: { laptop: 'Laptop', screens: 'Two screens', books: 'Books and tea' } },
    corner: { label: 'Corner', options: { plant: 'Plant', lamp: 'Lamp', cat: 'Cat' } },
} as const;

export type Part = keyof typeof ROOM;
export type Room = { [P in Part]: keyof (typeof ROOM)[P]['options'] };
export const PARTS = Object.keys(ROOM) as Part[];

const CHANGED = 'icpchue-room';
let saving: ReturnType<typeof setTimeout>;
const subscribe = (tell: () => void) => {
    window.addEventListener(CHANGED, tell);
    window.addEventListener('storage', tell);
    return () => { window.removeEventListener(CHANGED, tell); window.removeEventListener('storage', tell); };
};

/** Reads a saved room. Anything broken or unknown becomes the default. */
export function parseRoom(raw: string): Room {
    let saved: Record<string, unknown> = {};
    try { saved = JSON.parse(raw) ?? {}; } catch { /* nothing saved, or broken: the defaults */ }
    return Object.fromEntries(PARTS.map((part) => {
        const names = Object.keys(ROOM[part].options);
        return [part, names.includes(String(saved[part])) ? saved[part] : names[0]];
    })) as Room;
}

/** A member's own room. Undefined until the browser has read it. It is saved in the account, and a copy in the browser shows it at once. */
export function useRoom(userId?: number) {
    const key = `icpchue-room-${userId}`;
    const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? '', () => undefined);
    const room = useMemo(() => (raw === undefined || !userId ? undefined : parseRoom(raw)), [raw, userId]);
    useEffect(() => {
        // A new browser takes the room from the account
        if (!userId || localStorage.getItem(key) !== null) return;
        fetch('/api/user/preferences?keys=room', { credentials: 'include' }).then((res) => (res.ok ? res.json() : null)).then((data) => {
            if (!data || localStorage.getItem(key) !== null) return;
            localStorage.setItem(key, data.prefs?.room ?? '');
            window.dispatchEvent(new Event(CHANGED));
        }).catch(() => { /* it shows the default room */ });
    }, [key, userId]);
    const pick = useCallback((part: Part, name: string) => {
        const next = JSON.stringify({ ...parseRoom(localStorage.getItem(key) ?? ''), [part]: name });
        localStorage.setItem(key, next);
        window.dispatchEvent(new Event(CHANGED));
        // The last of several quick choices is the one that is saved
        clearTimeout(saving);
        saving = setTimeout(() => { fetch('/api/user/preferences', { method: 'POST', credentials: 'include', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefs: { room: next } }) }).catch(() => { /* this browser still has it */ }); }, 600);
    }, [key]);
    return { room, pick };
}
