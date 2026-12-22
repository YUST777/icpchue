import type { Monaco } from '@monaco-editor/react';

/** The dark editor on the black of the site instead of its own grey. Pass to the editor as beforeMount. */
export function siteTheme(monaco: Monaco) {
    monaco.editor.defineTheme('icpchue', {
        base: 'vs-dark',
        inherit: true,
        rules: [],
        colors: { 'editor.background': '#080808', 'editor.lineHighlightBorder': '#1b1b1b', 'editorStickyScroll.background': '#080808' },
    });
}
