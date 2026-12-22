import Link from 'next/link';
import Image from 'next/image';
import { BookOpen } from 'lucide-react';

const CONTEST_URL = 'https://codeforces.com/group/lEfcMyt0UC/contest/728330';

export default function Level0Contest1Content() {
    return (
        <div className="space-y-10 text-white">
            {/* Minimalist Contest Card */}
            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-[12px] bg-[var(--color-page)] border border-[var(--color-line)]">
                <div className="space-y-1">
                    <h2 className="text-xl sm:text-2xl font-medium text-white">
                        Contest #1 &bull; Level 0 (2027)
                    </h2>
                    <p className="text-sm text-[var(--color-text-secondary)] text-right" dir="rtl">
                        رابط المسابقة على كودفورسيز لمتابعة وحل المسائل (Upsolve).
                    </p>
                </div>
                <a
                    href={CONTEST_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[9px] bg-[#E8C15A] hover:bg-[#F3CD68] text-black text-sm font-medium transition-colors shrink-0"
                >
                    <span>Open Contest</span>
                </a>
            </section>

            {/* How to Join Section with Desktop & Mobile Guides */}
            <section className="space-y-6 pt-4 border-t border-[var(--color-line)]">
                <div className="space-y-2 text-right" dir="rtl">
                    <h3 className="text-lg sm:text-xl font-medium text-white">
                        طريقة الانضمام والتسجيل في المسابقة
                    </h3>
                    <ul className="space-y-2 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                        <li className="flex items-start gap-2">
                            <span className="text-[#E8C15A] font-medium shrink-0">1.</span>
                            <span>
                                اطلب الانضمام للجروب أولاً من <span className="text-white font-medium" dir="ltr">Member management</span> واضغط <span className="text-[#E8C15A] font-medium" dir="ltr">Join</span>.
                            </span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-[#E8C15A] font-medium shrink-0">2.</span>
                            <span>
                                بعد قبول الانضمام، ادخل على صفحة <span className="text-white font-medium" dir="ltr">Contests</span> واضغط <span className="text-[#E8C15A] font-medium" dir="ltr">Register</span> للدخول والتسجيل في المسابقة.
                            </span>
                        </li>
                    </ul>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                    {/* Desktop Guide */}
                    <div className="space-y-2.5">
                        <span className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider block text-right" dir="rtl">
                            الكمبيوتر واللابتوب &bull; Desktop
                        </span>
                        <div className="overflow-hidden rounded-[9px] border border-[var(--color-line)] bg-[var(--color-page)]">
                            <Image
                                src="/images/lessons/levels_camp/level0-2027/contest-join-desktop.webp"
                                alt="How to join contest on Desktop"
                                width={1024}
                                height={688}
                                className="w-full h-auto object-contain block"
                                priority
                            />
                        </div>
                    </div>

                    {/* Mobile Guide */}
                    <div className="space-y-2.5">
                        <span className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider block text-right" dir="rtl">
                            الموبايل &bull; Mobile
                        </span>
                        <div className="overflow-hidden rounded-[9px] border border-[var(--color-line)] bg-[var(--color-page)]">
                            <Image
                                src="/images/lessons/levels_camp/level0-2027/contest-join-mobile.webp"
                                alt="How to join contest on Mobile"
                                width={1024}
                                height={802}
                                className="w-full h-auto object-contain block"
                                priority
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Practice Sheets */}
            <section className="space-y-4 pt-6 border-t border-[var(--color-line)]">
                <div className="flex items-center gap-2.5 text-white justify-end" dir="rtl">
                    <BookOpen className="w-5 h-5 text-[#E8C15A]" />
                    <h3 className="text-base sm:text-lg font-medium text-white">شيتات التدريب المرتبطة</h3>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                    <Link
                        href="/dashboard/sheets/level-0/sheet-a"
                        className="group flex items-center justify-between p-4 rounded-[9px] bg-[var(--color-page)] border border-[var(--color-line)] hover:border-white/20 transition-colors"
                    >
                        <div>
                            <span className="font-medium text-sm text-white group-hover:text-[#E8C15A] transition-colors">Sheet A &bull; Data Types & Conditions</span>
                            <span className="block text-xs text-[var(--color-text-secondary)] mt-0.5">26 problems covering basic I/O and branching</span>
                        </div>
                    </Link>
                    <Link
                        href="/dashboard/sheets/level-0/sheet-b"
                        className="group flex items-center justify-between p-4 rounded-[9px] bg-[var(--color-page)] border border-[var(--color-line)] hover:border-white/20 transition-colors"
                    >
                        <div>
                            <span className="font-medium text-sm text-white group-hover:text-[#E8C15A] transition-colors">Sheet B &bull; Loops</span>
                            <span className="block text-xs text-[var(--color-text-secondary)] mt-0.5">26 problems covering loops and iterations</span>
                        </div>
                    </Link>
                </div>
            </section>
        </div>
    );
}
