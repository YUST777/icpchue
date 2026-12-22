'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { FEEDBACK_TOPIC, MESSAGE_MAX, MOODS, MOOD_NAME, type Mood } from '@/lib/feedback';
import { recapSeason, seen, TOUR_KEY, welcomeWaits } from '@/lib/welcome';
import { MOOD_ICON } from './moods';

const KEY = `icpchue-feedback:${FEEDBACK_TOPIC}`;
/** It comes at a random moment between these, in milliseconds on the dashboard. */
const SOONEST = 60_000, LATEST = 240_000, AGAIN = 20_000;
/** Someone who closes it is asked once more after this time. */
const REST = 5 * 864e5;
const ASK: Record<Mood, string> = { love: 'What do you love the most?', okay: 'What would make it better?', bad: 'What should we fix first?' };

interface Past { closed: number; at: number; done?: boolean }
const past = (): Past => { try { return { closed: 0, at: 0, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { closed: 9, at: 0 }; } };
const keep = (next: Past) => { try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage is blocked, and then it never comes */ } };
const mayAsk = () => { const { closed, at, done } = past(); return recapSeason() && !done && closed < 2 && Date.now() - at > REST; };
/** Something else has their attention: another pop-up, the tour, a new badge, or a field they type in. */
const busyNow = () => document.hidden || welcomeWaits() || !seen(TOUR_KEY) || !!document.querySelector('dialog[open], [role="dialog"], .driver-popover, .achievement-toast-in') || !!document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');

/** Asks once, at a random moment, if they like the update, and takes a message. */
export default function Feedback() {
    const [open, setOpen] = useState(false);
    const [mood, setMood] = useState<Mood>();
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState('');
    const field = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (!mayAsk()) return;
        let timer = 0, gone = false;
        const show = async () => {
            if (busyNow()) { timer = window.setTimeout(show, AGAIN); return; }
            // They may have answered on their phone
            const res = await fetch('/api/feedback', { credentials: 'include' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
            if (gone || !res) return;
            if (res.answered) return keep({ ...past(), done: true });
            setOpen(true);
        };
        timer = window.setTimeout(show, SOONEST + Math.random() * (LATEST - SOONEST));
        return () => { gone = true; clearTimeout(timer); };
    }, []);
    useEffect(() => { if (mood) field.current?.focus(); }, [mood]);
    useEffect(() => { if (!sent) return; const timer = setTimeout(() => setOpen(false), 4000); return () => clearTimeout(timer); }, [sent]);

    if (!open) return null;
    const post = async (what: { mood: Mood; message?: string }) => {
        const res = await fetch('/api/feedback', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...what, page: window.location.pathname }) });
        if (!res.ok) throw new Error((await res.json().catch(() => null))?.error);
        keep({ ...past(), done: true });
    };
    // The answer counts from the first click, also when no message follows
    const pick = (next: Mood) => { setMood(next); setError(''); post({ mood: next }).catch(() => { /* Send tries again */ }); };
    const close = () => { if (!mood) keep({ closed: past().closed + 1, at: Date.now() }); setOpen(false); };
    const send = async (e: FormEvent) => {
        e.preventDefault();
        if (busy || !mood) return;
        setBusy(true);
        setError('');
        try { await post({ mood, message }); setSent(true); } catch (failed) { setError((failed as Error).message || 'That was not sent. Try again.'); }
        setBusy(false);
    };

    return (
        <aside aria-label="Feedback" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
            className="achievement-toast-in fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[9000] rounded-[14px] border border-[var(--color-line)] bg-[var(--color-raised)] p-5 text-white shadow-[0_12px_40px_rgba(0,0,0,0.6)] md:inset-x-auto md:bottom-6 md:right-6 md:w-[380px]">
            <button type="button" onClick={close} aria-label="Close" className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-lg text-white/70 hover:bg-white/[0.08] hover:text-white"><X size={18} aria-hidden /></button>
            {sent ? <div role="status"><p className="pr-10 text-xl font-medium">Thank you</p><p className="mt-1 text-[15px] leading-6 text-[var(--color-text-secondary)]">We read every message.</p></div> : (
                <form onSubmit={send}>
                    <p className="pr-10 text-xl font-medium leading-7">Do you like the new ICPC HUE?</p>
                    <div role="group" aria-label="Your answer" className="mt-4 grid grid-cols-3 gap-2">
                        {MOODS.map((m) => {
                            const Icon = MOOD_ICON[m], on = m === mood;
                            return <button key={m} type="button" aria-pressed={on} onClick={() => pick(m)} className={`flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-[10px] border text-sm transition-colors ${on ? 'border-[var(--color-accent)] text-[var(--color-accent)]' : 'border-[var(--color-line)] text-white hover:border-white/30 hover:bg-white/[0.06]'}`}><Icon size={24} strokeWidth={1.7} aria-hidden className={on && m === 'love' ? 'fill-current' : ''} />{MOOD_NAME[m]}</button>;
                        })}
                    </div>
                    {mood && <>
                        <label htmlFor="feedback-message" className="ui-label !mb-1.5 mt-4">{ASK[mood]}</label>
                        <textarea ref={field} id="feedback-message" dir="auto" rows={3} maxLength={MESSAGE_MAX} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write to us, in Arabic or English" className="ui-field resize-none !text-base" />
                        {error && <p role="alert" className="mt-2 text-sm text-[var(--color-bad)]">{error}</p>}
                        <button type="submit" disabled={busy || !message.trim()} className="ui-button-primary mt-3 w-full disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Sending' : 'Send'}</button>
                    </>}
                </form>
            )}
        </aside>
    );
}
