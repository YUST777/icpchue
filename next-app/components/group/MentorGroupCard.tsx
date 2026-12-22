'use client';

import Link from 'next/link';
import Image from 'next/image';
import { MessageCircle, Users, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';

export type Result =
    | { status: 'assigned'; group: { name: string; mentorName: string | null; inviteLink: string } }
    | { status: 'not_enrolled' }
    | { status: 'full' }
    | { status: 'staff' };

/** What a trainee sees on /group for each state of their mentor group. */
export function MentorGroupCard({ result, error }: { result: Result | null; error: string | null }) {
    return (
        <div className="min-h-[100dvh] bg-[var(--color-page)] text-white flex items-center justify-center px-4 py-10">
            <div className="w-full max-w-md">
                <div className="flex justify-center mb-6">
                    <Image src="/icpchue-logo.webp" alt="ICPC HUE" width={56} height={56} priority />
                </div>

                <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] p-6 sm:p-8 text-center">
                    {!result && !error && (
                        <div className="py-10 flex flex-col items-center gap-3 text-[var(--color-text-secondary)]">
                            <Loader2 className="w-6 h-6 animate-spin text-[#E8C15A]" />
                            <p className="text-sm">Finding your mentor group…</p>
                        </div>
                    )}

                    {error && (
                        <div className="py-6">
                            <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
                            <p className="font-medium">{error}</p>
                            <button type="button" onClick={() => location.reload()} className="mt-5 px-5 py-2.5 rounded-[9px] bg-white/[0.04] border border-[var(--color-line)] text-sm font-medium hover:bg-white/[0.12]">
                                Try again
                            </button>
                        </div>
                    )}

                    {result?.status === 'assigned' && (
                        <>
                            <p className="text-xs uppercase tracking-[0.2em] text-[#E8C15A] font-medium mb-2">ICPC HUE · Season 2027</p>
                            <h1 className="text-2xl sm:text-3xl font-medium mb-1">Your mentor group</h1>
                            <p className="text-[var(--color-text-secondary)] text-sm mb-6" dir="rtl" lang="ar">ده جروب المنتور بتاعك، هيتابعك طول الموسم</p>

                            <div className="rounded-[12px] border border-[#E8C15A]/25 bg-[#E8C15A]/[0.06] p-5 mb-6">
                                <div className="flex items-center justify-center gap-2 text-[#E8C15A] mb-1">
                                    <Users className="w-5 h-5" />
                                    <span className="text-xl font-medium">{result.group.name}</span>
                                </div>
                                {result.group.mentorName && (
                                    <p className="text-sm text-[var(--color-text-secondary)]">Mentor: <span className="font-medium text-white">{result.group.mentorName}</span></p>
                                )}
                            </div>

                            <a
                                href={result.group.inviteLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                    // Record the tap without delaying WhatsApp opening.
                                    const ok = navigator.sendBeacon?.('/api/mentor-group', new Blob(['{}'], { type: 'text/plain' }));
                                    if (!ok) fetch('/api/mentor-group', { method: 'POST', keepalive: true, credentials: 'include' }).catch(() => {});
                                }}
                                className="flex items-center justify-center gap-2 w-full py-3.5 rounded-[9px] bg-[#25D366] text-[var(--color-page)] font-medium text-base hover:brightness-110 transition"
                            >
                                <MessageCircle className="w-5 h-5" />
                                Join on WhatsApp
                            </a>
                            <p className="text-xs text-[var(--color-text-secondary)] mt-4" dir="rtl" lang="ar">لو انت في الجروب بالفعل، مش محتاج تعمل حاجة ✅</p>
                        </>
                    )}

                    {result?.status === 'not_enrolled' && (
                        <div className="py-4">
                            <AlertCircle className="w-10 h-10 text-[#E8C15A] mx-auto mb-3" />
                            <h1 className="text-xl font-medium mb-2">Use your Horus University account</h1>
                            <p className="text-sm text-[var(--color-text-secondary)]">Mentor groups are matched by your student ID, so sign in with your university email (your student ID @horus.edu.eg). If you think this is a mistake, contact the ICPC HUE team.</p>
                        </div>
                    )}

                    {result?.status === 'staff' && (
                        <div className="py-4">
                            <AlertCircle className="w-10 h-10 text-[#E8C15A] mx-auto mb-3" />
                            <h1 className="text-xl font-medium mb-2">You lead the mentor groups</h1>
                            <p className="text-sm text-[var(--color-text-secondary)]">Mentors and admins are not placed in a group as trainees. Your trainees are on the mentor dashboard.</p>
                            <Link href="/dashboard/mentor" className="mt-3 inline-block text-sm text-[#E8C15A] hover:underline">Open the mentor dashboard</Link>
                        </div>
                    )}

                    {result?.status === 'full' && (
                        <div className="py-4">
                            <AlertCircle className="w-10 h-10 text-[#E8C15A] mx-auto mb-3" />
                            <h1 className="text-xl font-medium mb-2">All mentor groups are full</h1>
                            <p className="text-sm text-[var(--color-text-secondary)]">We&apos;ll open more places soon. Contact the ICPC HUE team and we&apos;ll add you.</p>
                        </div>
                    )}
                </div>

                <Link href="/dashboard" className="mt-5 flex items-center justify-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-white">
                    <ArrowLeft className="w-4 h-4" /> Back to dashboard
                </Link>
            </div>
        </div>
    );
}
