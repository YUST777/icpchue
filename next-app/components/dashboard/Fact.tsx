import type { ReactNode } from 'react';

/** A number with what it counts under it. */
export function Fact({ value, children }: { value: number; children: ReactNode }) {
    return <span className="block"><span className="block text-[28px] font-medium leading-8 tabular-nums">{value}</span><span className="block text-sm text-[var(--color-text-secondary)]">{children}</span></span>;
}
