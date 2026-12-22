'use client';

import { ReactNode } from 'react';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { AuthProvider } from '@/contexts/AuthContext';
import ExtensionCFSync from '@/components/core/ExtensionCFSync';
import StyledJsxRegistry from '@/components/core/StyledJsxRegistry';

interface ProvidersProps {
    children: ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
    return (
        <StyledJsxRegistry>
        <LanguageProvider>
            <AuthProvider>
                <ExtensionCFSync />
                {children}
            </AuthProvider>
        </LanguageProvider>
        </StyledJsxRegistry>
    );
}
