'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/** How a list slides away when something opens. */
export const MOVE = { duration: 0.75, ease: [0.32, 0.72, 0, 1] } as const;

/** Follows `value` once it has stood still for a moment, so sweeping the mouse over a list does not set everything off. */
export function useSettled<T>(value: T, ms = 130): T {
    const [settled, setSettled] = useState(value);
    useEffect(() => {
        const wait = setTimeout(() => setSettled(value), ms);
        return () => clearTimeout(wait);
    }, [value, ms]);
    return settled;
}

/** Fades from one content to the next in the same place whenever `id` changes. */
export function Swap({ id, className = '', children }: { id: string; className?: string; children: ReactNode }) {
    return (
        <span className={`grid ${className}`}>
            <AnimatePresence initial={false}>
                <motion.span key={id} className="min-w-0 [grid-area:1/1]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                    {children}
                </motion.span>
            </AnimatePresence>
        </span>
    );
}
