import { Suspense, type ReactNode } from 'react';
import { SessionsRoom } from '@/components/sessions/SessionsRoom';

/** One room for the list and every video, so going between them is a movement and not a new page. */
export default function SessionsLayout({ children }: { children: ReactNode }) {
    return (
        <Suspense>
            <SessionsRoom>{children}</SessionsRoom>
        </Suspense>
    );
}
