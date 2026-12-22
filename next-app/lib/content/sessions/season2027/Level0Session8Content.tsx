import { Presentation } from 'lucide-react';

import SlideViewer from '@/components/sessions/SlideViewer';

const SLIDE_COUNT = 18;

export default function Level0Session8Content() {
    return (
        <div className="space-y-12 text-white">
            {/* Slide Deck Viewer */}
            <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-2xl font-medium text-white">Session slides</h2>
                    <a
                        href="/sessions/2027/level0/session-08/ICPC-HUE-Session-08-STL-Practice.pptx"
                        download="ICPC-HUE-Session-08-STL-Practice.pptx"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.12] border border-[var(--color-line)] text-xs font-medium text-white hover:text-white transition-colors self-start sm:self-auto"
                    >
                        <Presentation className="w-3.5 h-3.5 text-[#E8C15A]" />
                        <span>Download PowerPoint (PPTX)</span>
                    </a>
                </div>

                <SlideViewer
                    basePath="/sessions/2027/level0/session-08/slides"
                    count={SLIDE_COUNT}
                    title="Session 08: C++ STL Containers & Practice Problems"
                />
            </section>
        </div>
    );
}
