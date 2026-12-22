'use client';

import { useState, type ReactNode } from 'react';
import { useServerInsertedHTML } from 'next/navigation';
import { StyleRegistry, createStyleRegistry } from 'styled-jsx';

/** Sends `<style jsx>` with the page. Without it those styles arrive with the scripts, and the page jumps. */
export default function StyledJsxRegistry({ children }: { children: ReactNode }) {
    const [registry] = useState(() => createStyleRegistry());
    useServerInsertedHTML(() => {
        const styles = registry.styles();
        registry.flush();
        return <>{styles}</>;
    });
    return <StyleRegistry registry={registry}>{children}</StyleRegistry>;
}
