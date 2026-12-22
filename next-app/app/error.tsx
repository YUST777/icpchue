'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { reportClientError } from '@/lib/observability/report-client-error';

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        reportClientError({ kind: 'react', message: `${error.name}: ${error.message}`, stack: error.stack, digest: error.digest });
    }, [error]);

    return (
        <div dir="ltr" className="flex min-h-[100dvh] w-full items-center justify-center bg-[var(--color-page)] px-6 text-center">
            <div className="max-w-sm">
                <h1 className="mb-2 text-xl font-medium text-white">Something went wrong</h1>
                <p className="mb-6 text-sm text-[var(--color-text-secondary)]">We logged the problem and will look into it. Please try again.</p>
                <div className="flex items-center justify-center gap-3">
                    <button type="button" onClick={() => reset()} className="rounded-[9px] bg-[var(--color-action)] px-5 py-2.5 text-sm font-medium text-black hover:bg-[var(--color-action-hover)]">
                        Try again
                    </button>
                    <Link href="/" className="rounded-[9px] border border-[var(--color-line)] px-5 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:text-white">
                        Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
