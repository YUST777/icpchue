import Link from 'next/link';
import { Presentation, Code2 } from 'lucide-react';

import SlideViewer from '@/components/sessions/SlideViewer';

const SLIDE_COUNT = 31;

/** Remaining problems from Sheet C (Arrays) to complete the full sheet (A-H, T, V were assigned in Session 04). */
const SHEET_C_REMAINING = [
    ['I', 'Smallest Pair'],
    ['J', 'Lucky Array'],
    ['K', 'Sum Digits'],
    ['L', 'Max Subarray'],
    ['M', 'Replace MinMax'],
    ['N', 'Check Code'],
    ['O', 'Fibonacci'],
    ['P', 'Minimize Number'],
    ['Q', 'Count Subarrays'],
    ['R', 'Permutation with arrays'],
    ['S', 'Search In Matrix'],
    ['U', 'Is B a subsequence of A?'],
    ['W', 'Mirror Array'],
    ['X', '8 Neighbors'],
    ['Y', 'Range sum query'],
    ['Z', 'Binary Search'],
] as const;

export default function Level0Session6Content() {
    return (
        <div className="space-y-12 text-white">
            {/* Slide Deck Viewer */}
            <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-2xl font-medium text-white">Session slides</h2>
                    <a
                        href="/sessions/2027/level0/session-06/ICPC-HUE-Session-05-Complexity-Adhoc.pptx"
                        download="ICPC-HUE-Session-05-Complexity-Adhoc.pptx"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.12] border border-[var(--color-line)] text-xs font-medium text-white hover:text-white transition-colors self-start sm:self-auto"
                    >
                        <Presentation className="w-3.5 h-3.5 text-[#E8C15A]" />
                        <span>Download PowerPoint (PPTX)</span>
                    </a>
                </div>

                <SlideViewer
                    basePath="/sessions/2027/level0/session-06"
                    count={SLIDE_COUNT}
                    title="Session 06: Time Complexity & Ad-hoc"
                />
            </section>

            {/* Assignment Section (التاسك) */}
            <section className="space-y-6 pt-8 border-t border-[var(--color-line)]">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Code2 className="w-6 h-6 text-[#E8C15A]" />
                        <h2 className="text-2xl font-medium text-white tracking-wide">التاسك &bull; Assignment</h2>
                    </div>
                    <p className="text-sm text-[var(--color-text-secondary)]">
                        Complete the rest of{' '}
                        <Link href="/dashboard/sheets/level-0/sheet-c" className="font-medium text-[#E8C15A] hover:underline">
                            Sheet C (Arrays)
                        </Link>{' '}
                        to finish the full sheet (A&ndash;H, T, and V were assigned in Session 04).
                    </p>
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium text-white flex items-center gap-2">
                            <span>Remaining Problems</span>
                            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#E8C15A]/15 text-[#E8C15A] border border-[#E8C15A]/30">
                                I&ndash;S, U, W&ndash;Z (16 problems)
                            </span>
                        </h3>
                        <Link
                            href="/dashboard/sheets/level-0/sheet-c"
                            className="text-xs text-[var(--color-text-secondary)] hover:text-[#E8C15A] transition-colors"
                        >
                            Open Full Sheet &rarr;
                        </Link>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                        {SHEET_C_REMAINING.map(([letter, title]) => (
                            <Link
                                key={letter}
                                href={`/dashboard/sheets/level-0/sheet-c/${letter}`}
                                className="group flex items-center gap-3 bg-[var(--color-surface)] px-4 py-3 rounded-[9px] border border-[var(--color-line)] hover:border-[#E8C15A]/40 transition-colors"
                            >
                                <span className="w-6 shrink-0 font-mono text-sm font-medium text-[#E8C15A]">{letter}</span>
                                <span className="flex-1 text-sm font-medium text-white group-hover:text-white">{title}</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}
