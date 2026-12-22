import { FileText } from 'lucide-react';

export function FullRevisionContent() {
    return (
        <div className="space-y-6 text-white">
            <section className="bg-[var(--color-surface)] rounded-[12px] border border-[var(--color-line)] p-6 sm:p-8">
                <h3 className="text-xl font-medium mb-4 text-white">Session Overview</h3>
                <p className="text-[var(--color-text-secondary)] mb-6">
                    This session covers a complete revision of the Programming 1 curriculum, including key concepts, problem-solving strategies, and preparation for the final exam.
                </p>

                <div className="bg-black/30 rounded-[9px] p-6 border border-[var(--color-line)]">
                    <h4 className="text-[#E8C15A] font-medium text-lg mb-4 flex items-center gap-2">
                        <span className="bg-[#E8C15A] text-black w-6 h-6 rounded flex items-center justify-center text-xs">T</span>
                        Video Timeline
                    </h4>
                    <div className="space-y-3 font-mono text-sm">
                        <div className="flex items-center justify-between p-2 hover:bg-white/[0.08] rounded transition-colors group">
                            <span className="text-white group-hover:text-white">Iostream</span>
                            <span className="text-[#E8C15A]">01:51</span>
                        </div>
                        <div className="flex items-center justify-between p-2 hover:bg-white/[0.08] rounded transition-colors group">
                            <span className="text-white group-hover:text-white">if/else & Return & Switch</span>
                            <span className="text-[#E8C15A]">17:21</span>
                        </div>
                        <div className="flex items-center justify-between p-2 hover:bg-white/[0.08] rounded transition-colors group">
                            <span className="text-white group-hover:text-white">Arrays & Loops</span>
                            <span className="text-[#E8C15A]">29:23</span>
                        </div>
                        <div className="flex items-center justify-between p-2 hover:bg-white/[0.08] rounded transition-colors group">
                            <span className="text-white group-hover:text-white">Continue/break & 2D Array & Nested For</span>
                            <span className="text-[#E8C15A]">40:48</span>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

export function ExamTrainingContent() {
    return (
        <div className="space-y-6 text-white">
            <section className="bg-[var(--color-surface)] rounded-[12px] border border-[var(--color-line)] p-6 sm:p-8">
                <h3 className="text-xl font-medium mb-4 text-white">Session Overview</h3>
                <p className="text-[var(--color-text-secondary)]">
                    This is the recording of the live exam training session. Watch the video to review the problems and solutions discussed during the class.
                </p>
            </section>

            <section className="bg-[var(--color-surface)] rounded-[12px] border border-[var(--color-line)] p-6 sm:p-8">
                <h3 className="text-xl font-medium mb-4 text-white flex items-center gap-2">
                    <FileText className="w-6 h-6 text-[#E8C15A]" />
                    Session Materials
                </h3>
                <div className="grid gap-4">
                    <a
                        href="/images/lessons/pro1/Revision%20Questions.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 bg-white/[0.04] hover:bg-white/[0.12] rounded-[9px] border border-[var(--color-line)] transition-all group"
                    >
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#E8C15A]/10 rounded-lg group-hover:bg-[#E8C15A]/20 transition-colors">
                                <FileText className="w-5 h-5 text-[#E8C15A]" />
                            </div>
                            <div>
                                <div className="font-medium text-white group-hover:text-[#E8C15A] transition-colors">Revision Questions</div>
                                <div className="text-xs text-[var(--color-text-secondary)]">PDF Document</div>
                            </div>
                        </div>
                    </a>
                </div>
            </section>
        </div>
    );
}
