'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

/** The month on a button, and the other months in a list under it. */
export function MonthPicker({ months, value, onPick }: { months: { month: string; label: string }[]; value: string; onPick: (month: string) => void }) {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!open) return;
        const outside = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
        const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        document.addEventListener('keydown', escape);
        return () => {
            document.removeEventListener('pointerdown', outside);
            document.removeEventListener('focusin', outside);
            document.removeEventListener('keydown', escape);
        };
    }, [open]);

    return (
        <div ref={box} className="relative">
            <button ref={button} type="button" aria-expanded={open} aria-label={`Month: ${months.find((m) => m.month === value)?.label}`} onClick={() => setOpen(!open)} className={`flex h-10 items-center gap-2 rounded-[9px] border bg-[var(--color-surface)] pl-4 pr-3 text-[15px] transition-colors hover:border-white/25 ${open ? 'border-white/25' : 'border-[var(--color-line)]'}`}>
                {months.find((m) => m.month === value)?.label.split(' ')[0]}
                <ChevronDown size={17} aria-hidden className={`text-[var(--color-text-secondary)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <ul className="absolute left-0 top-12 z-30 min-w-[200px] rounded-[9px] border border-[var(--color-line)] bg-[var(--color-raised)] p-1 shadow-xl shadow-black/60 sm:left-auto sm:right-0">
                    {months.map((m) => (
                        <li key={m.month}>
                            <button type="button" aria-current={m.month === value || undefined} onClick={() => { onPick(m.month); setOpen(false); button.current?.focus(); }} className={`flex h-10 w-full items-center justify-between gap-4 rounded-md px-3 text-left text-[15px] transition-colors hover:bg-white/[0.08] ${m.month === value ? 'font-medium text-[var(--color-accent)]' : ''}`}>
                                {m.label}
                                {m.month === value && <Check size={16} aria-hidden />}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
