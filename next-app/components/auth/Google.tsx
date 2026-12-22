import type { ReactNode } from 'react';

const G = () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
        <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.87c2.27-2.09 3.58-5.17 3.58-8.81Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.1A12 12 0 0 0 12 24Z" />
        <path fill="#FBBC05" d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.28a12 12 0 0 0 0 10.76l3.99-3.1Z" />
        <path fill="#EA4335" d="M12 4.77c1.77 0 3.35.6 4.6 1.8l3.43-3.43A11.97 11.97 0 0 0 1.28 6.62l3.99 3.1C6.22 6.87 8.87 4.77 12 4.77Z" />
    </svg>
);

const open = process.env.NEXT_PUBLIC_GOOGLE_OPEN === '1';

/** The way in for everybody. A plain link, because the page leaves the site. `to` is where to land after it. */
export const GoogleButton = ({ to }: { to?: string }) => open && (
    <a href={`/api/auth/google${to ? `?redirect=${encodeURIComponent(to)}` : ''}`} className="ui-button-secondary w-full !min-h-[48px] !text-base"><G />Continue with Google</a>
);

export const Or = ({ children }: { children: ReactNode }) => open && (
    <div className="my-5 flex items-center gap-4 text-[13px] text-[var(--color-text-secondary)] before:h-px before:flex-1 before:bg-[var(--color-line)] after:h-px after:flex-1 after:bg-[var(--color-line)]">{children}</div>
);
