import { Suspense, type ReactNode } from 'react';
import { SheetsRoom } from '@/components/sheets/SheetsRoom';

/** One room for the list and every sheet, so opening one is a movement and not a new page. */
export default function SheetsLayout({ children }: { children: ReactNode }) {
    return (
        <Suspense>
            <SheetsRoom>{children}</SheetsRoom>
        </Suspense>
    );
}
