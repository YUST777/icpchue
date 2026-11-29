import Link from 'next/link';
import { Presentation, Code2 } from 'lucide-react';

import SlideViewer from '@/components/sessions/SlideViewer';

const SLIDE_COUNT = 33;

/** Assignment: Level 0, Sheet H (General Easy), the first 7 problems. */
const ASSIGNMENT = [
    ['A', 'Palindromes Replace'],
    ['B', 'Watermelon'],
    ['C', 'Koko And The Transformation'],
    ['D', 'Bear and Big Brother'],
    ['E', 'George and Accommodation'],
    ['F', 'Fox And Snake'],
    ['G', 'Magnets'],
] as const;

export default function Level0Session7Content() {
    return (
        <div className="space-y-12 text-white/90">
            {/* Slide Deck Viewer */}
            <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-2xl font-medium text-white">Session slides</h2>
                    <a
                        href="/sessions/2027/level0/session-07/ICPC-HUE-Session-07-STL.pptx"
                        download="ICPC-HUE-Session-07-STL.pptx"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-white/80 hover:text-white transition-colors self-start sm:self-auto"
                    >
                        <Presentation className="w-3.5 h-3.5 text-[#E8C15A]" />
                        <span>Download PowerPoint (PPTX)</span>
                    </a>
                </div>

                <SlideViewer
                    basePath="/sessions/2027/level0/session-07"
                    count={SLIDE_COUNT}
                    title="Session 07: Standard Template Library (STL)"
                />
            </section>

            {/* Assignment Section (التاسك) */}
            <section className="space-y-6 pt-8 border-t border-white/10">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Code2 className="w-6 h-6 text-[#E8C15A]" />
                        <h2 className="text-2xl font-bold text-white tracking-wide">التاسك &bull; Assignment</h2>
                    </div>
                    <p className="text-sm text-white/70">
                        Solve the first 7 problems of{' '}
                        <Link href="/dashboard/sheets/level-0/sheet-h" className="font-semibold text-[#E8C15A] hover:underline">
                            Sheet H (General Easy)
                        </Link>
                        .
                    </p>
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <span>Required Problems</span>
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#E8C15A]/15 text-[#E8C15A] border border-[#E8C15A]/30">
                                A to G (7 problems)
                            </span>
                        </h3>
                        <Link
                            href="/dashboard/sheets/level-0/sheet-h"
                            className="text-xs text-white/60 hover:text-[#E8C15A] transition-colors"
                        >
                            Open Full Sheet &rarr;
                        </Link>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                        {ASSIGNMENT.map(([letter, title]) => (
                            <Link
                                key={letter}
                                href={`/dashboard/sheets/level-0/sheet-h/${letter}`}
                                className="group flex items-center gap-3 bg-[#121214] px-4 py-3 rounded-xl border border-white/10 hover:border-[#E8C15A]/40 transition-colors"
                            >
                                <span className="w-6 shrink-0 font-mono text-sm font-bold text-[#E8C15A]">{letter}</span>
                                <span className="flex-1 text-sm font-medium text-white/85 group-hover:text-white">{title}</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}
