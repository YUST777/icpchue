'use client';

import { useMemo, useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { ChevronDown, X } from 'lucide-react';
import type { PublicProfile, PublicSheet } from '@/lib/profile/public-profile';
import { getAchievementMeta } from '@/lib/achievements/catalog';
import { RARITY_TEXT, holderShare, rarityFromShare, shareLabel, type Rarity } from '@/lib/achievements/rarity';
import { cachedHolderStats, loadHolderStats, type HolderStats } from '@/lib/achievements/holder-stats';
import { SOCIALS, type SocialLinks } from '@/lib/profile/socials';
import { useAuth } from '@/contexts/AuthContext';
import { parseRoom } from '@/hooks/useRoom';
import { RoomArt } from '@/components/dashboard/RoomArt';
import { getDisplayName } from '@/lib/utils';

const Badge3D = dynamic(() => import('@/components/3d/Badge3D'), { ssr: false });
import AchievementDetail, { type AchievementDetailData } from '@/components/achievements/AchievementDetail';
import CodeforcesStatsCard from '@/components/profile/CodeforcesStatsCard';

const ACHIEVEMENT_MODELS: Record<string, { modelPath: string; scale?: number; spin?: boolean }> = {
    'ecpc-2026': { modelPath: '/3d/ecpc-2026.glb', scale: 1.3, spin: true },
    welcome: { modelPath: '/3d/WELCOME.glb', scale: 2, spin: true },
    instructor: { modelPath: '/3d/instructor.glb', scale: 2, spin: true },
    'rank1-march-2026': { modelPath: '/3d/rank1_march.glb', scale: 1.5, spin: true },
    mentor: { modelPath: '/3d/mentor.glb', scale: 2, spin: true },
    'hello-world': { modelPath: '/3d/hello-world.glb', scale: 2, spin: true },
    'streak-3': { modelPath: '/3d/streak-3.glb', scale: 2, spin: true },
    'streak-7': { modelPath: '/3d/streak-7.glb', scale: 2, spin: true },
    'streak-14': { modelPath: '/3d/streak-14.glb', scale: 2, spin: true },
    'streak-30': { modelPath: '/3d/streak-30.glb', scale: 2, spin: true },
    'streak-60': { modelPath: '/3d/streak-60.glb', scale: 2, spin: true },
    'disciplined-7': { modelPath: '/3d/disciplined-7.glb', scale: 2, spin: true },
    'disciplined-program': { modelPath: '/3d/disciplined-program.glb', scale: 2, spin: true },
    comeback: { modelPath: '/3d/comeback.glb', scale: 2, spin: true },
    'sheet-1': { modelPath: '/3d/sheet-1.glb', scale: 2, spin: true },
    'sheet-2': { modelPath: '/3d/sheet-2.glb', scale: 2, spin: true },
    'sheet-3': { modelPath: '/3d/sheet-3.glb', scale: 2, spin: true },
    'sheet-4': { modelPath: '/3d/sheet-4.glb', scale: 2, spin: true },
    'sheet-5': { modelPath: '/3d/sheet-5.glb', scale: 2, spin: true },
    'sheet-6': { modelPath: '/3d/sheet-6.glb', scale: 2, spin: true },
    'sheet-7': { modelPath: '/3d/sheet-7.glb', scale: 2, spin: true },
};

function getBadgeModel(id: string) {
    const podium = /^podium-\d{4}-\d{2}-([123])$/.exec(id);
    if (podium) return { modelPath: `/3d/podium-${podium[1]}.glb`, scale: 2, spin: false };
    return ACHIEVEMENT_MODELS[id] || { modelPath: `/3d/${id}.glb`, scale: 2, spin: true };
}

// Global marketing CSS restyles h1-h3, p and section, so this view sticks to
// divs/spans and sets every size itself.


const ROLE_LABEL: Record<string, string> = { owner: 'Founder', instructor: 'Instructor', mentor: 'Mentor' };
const SITE_URL = 'https://icpchue.com';

const CARD = 'rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 md:p-5';
const LABEL = 'text-[10px] font-mono text-[var(--color-text-secondary)]';

export default function PublicProfileView({ profile }: { profile: PublicProfile }) {
    const name = getDisplayName(profile.name) || 'Member';
    const shareUrl = `${SITE_URL}/profile/${profile.studentId}`;
    const { user } = useAuth();
    const isOwner = !!user && (user.publicId ?? user.email?.split('@')[0]) === profile.studentId;
    const [copied, setCopied] = useState(false);
    const [openBadge, setOpenBadge] = useState<AchievementDetailData | null>(null);
    const [socials, setSocials] = useState<SocialLinks>(profile.socials || {});
    const [holderStats, setHolderStats] = useState<HolderStats | null>(() => cachedHolderStats());
    useEffect(() => { loadHolderStats().then(d => d && setHolderStats(d)); }, []);

    const room = useMemo(() => parseRoom(profile.room), [profile.room]);

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch { /* clipboard blocked: the link is still visible in the address bar */ }
    };

    const share = async () => {
        if (navigator.share) {
            try { await navigator.share({ title: `${name} on ICPC HUE`, url: shareUrl }); } catch { /* cancelled */ }
        } else {
            await copyLink();
        }
    };

    const levels = new Map<number, { name: string; sheets: PublicSheet[] }>();
    for (const sheet of profile.sheets) {
        const level = levels.get(sheet.levelNumber) ?? { name: sheet.levelName, sheets: [] };
        level.sheets.push(sheet);
        levels.set(sheet.levelNumber, level);
    }

    const { stats, codeforces } = profile;
    const totalProblems = profile.sheets.reduce((n, s) => n + s.total, 0);
    const solvedPct = totalProblems ? Math.min(100, Math.round((stats.solved / totalProblems) * 100)) : 0;
    const joined = profile.joinedAt && new Date(profile.joinedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    const roleLabel = ROLE_LABEL[profile.role];

    return (
        <div className="ui-compact grid grid-cols-2 md:grid-cols-4 gap-3">
            <div role="img" aria-label={`${name}'s room`} className="relative col-span-full h-[240px] overflow-hidden rounded-[14px] border border-[var(--color-line)] md:h-[340px]"><RoomArt room={room} won={profile.won ?? undefined} /></div>
            {/* Identity */}
            <div className={`${CARD} col-span-2 md:row-span-2 flex flex-col gap-5`}>
                <div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="!text-2xl md:!text-[28px] !leading-tight font-medium tracking-tight text-white break-words">{name}</h1>
                        {roleLabel && (
                            <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-mono text-[var(--color-text-secondary)]">{roleLabel}</span>
                        )}
                    </div>
                    <div className="mt-1 text-sm font-mono text-[var(--color-text-secondary)]">{profile.online && !profile.username ? 'Online member' : `@${profile.studentId}`}</div>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                    {profile.country && <Fact label="Country" value={profile.country} wide />}
                    {profile.faculty && <Fact label="Faculty" value={profile.faculty} wide />}
                    {profile.studentLevel && <Fact label="Year" value={profile.studentLevel} />}
                    {joined && <Fact label="Joined" value={joined} />}
                </dl>

                <Socials socials={socials} isOwner={isOwner} onSaved={setSocials} />

                <div className="mt-auto flex gap-2">
                    <button type="button" onClick={share}
                        className="flex-1 inline-flex items-center justify-center gap-2 h-9 px-3 rounded-[9px] bg-[var(--color-action)] text-xs font-medium text-black hover:bg-[var(--color-action-hover)] transition-colors cursor-pointer">
                        Share profile
                    </button>
                    <button type="button" onClick={copyLink}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[9px] border border-[var(--color-line)] bg-white/[0.04] text-xs text-white hover:bg-white/[0.12] transition-colors cursor-pointer">
                        {copied ? 'Copied' : 'Copy link'}
                    </button>
                </div>
            </div>

            {/* Solved */}
            <div className={`${CARD} flex flex-col justify-between gap-4`}>
                <Label>Solved</Label>
                <div>
                    <div className="text-3xl font-medium text-white tabular-nums leading-none">{stats.solved}</div>
                    {totalProblems > 0 && (
                        <>
                            <div className="mt-3 h-1 rounded-full bg-white/[0.08] overflow-hidden">
                                <div className="h-full rounded-full bg-[#E8C15A]" style={{ width: `${solvedPct}%` }} />
                            </div>
                            <div className="mt-2 text-[11px] text-[var(--color-text-secondary)] tabular-nums">of {totalProblems} in started sheets</div>
                        </>
                    )}
                </div>
            </div>

            {/* Streak */}
            <div className={`${CARD} flex flex-col justify-between gap-4`}>
                <Label>Streak</Label>
                <div>
                    <div className="text-3xl font-medium text-white tabular-nums leading-none">
                        {stats.currentStreak}<span className="ml-1 text-base text-[var(--color-text-secondary)]">days</span>
                    </div>
                    <div className="mt-2 text-[11px] text-[var(--color-text-secondary)] tabular-nums">Best {stats.maxStreak} · {stats.activeDays} active days</div>
                </div>
            </div>

            {/* Codeforces */}
            {codeforces ? (
                <a href={`https://codeforces.com/profile/${encodeURIComponent(codeforces.handle)}`} target="_blank" rel="noopener noreferrer"
                    className={`${CARD} col-span-2 group flex flex-col justify-between gap-4 hover:border-white/20 transition-colors`}>
                    <div className="flex items-center justify-between">
                        <Label>Codeforces</Label>
                        <span className="text-[11px] text-[var(--color-text-secondary)] transition-colors group-hover:text-white">Open</span>
                    </div>
                    <div className="flex items-end justify-between gap-4">
                        <div className="min-w-0">
                            <div className={`text-3xl font-medium tabular-nums leading-none ${cfColor(codeforces.rating)}`}>{codeforces.rating || 'Unrated'}</div>
                            <div className="mt-2 text-[11px] text-[var(--color-text-secondary)] truncate">
                                {codeforces.rating ? <><span className={`capitalize ${cfColor(codeforces.rating)}`}>{codeforces.rank}</span> · </> : null}
                                <span className="font-mono">{codeforces.handle}</span>
                            </div>
                        </div>
                        {codeforces.maxRating ? (
                            <div className="text-right shrink-0">
                                <div className={LABEL}>Max</div>
                                <div className={`mt-1 text-sm font-medium tabular-nums ${cfColor(codeforces.maxRating)}`}>{codeforces.maxRating}</div>
                            </div>
                        ) : null}
                    </div>
                </a>
            ) : (
                <div className={`${CARD} col-span-2 flex flex-col justify-between gap-4`}>
                    <Label>Codeforces</Label>
                    <div className="text-sm text-[var(--color-text-secondary)]">No Codeforces account linked.</div>
                </div>
            )}

            {/* Codeforces Insights & Milestones */}
            {codeforces && (
                <CodeforcesStatsCard studentId={profile.studentId} handle={codeforces.handle} />
            )}

            {/* Sheets */}
            <div className={`${CARD} col-span-2 md:col-span-4`}>
                <div className="flex items-center justify-between gap-3 mb-4">
                    <Label>Sheets</Label>
                    {profile.sheets.length > 0 && (
                        <span className="text-[11px] text-[var(--color-text-secondary)] tabular-nums">{stats.sheetsDone} of {stats.sheetsStarted} completed</span>
                    )}
                </div>
                {profile.sheets.length === 0 ? (
                    <div className="text-sm text-[var(--color-text-secondary)]">No sheets solved yet.</div>
                ) : (
                    <div className="space-y-4">
                        {[...levels.entries()].map(([levelNumber, level]) => (
                            <div key={levelNumber}>
                                <div className="mb-2 text-xs font-medium text-[var(--color-text-secondary)]">Level {levelNumber} · {level.name}</div>
                                <ul className="grid md:grid-cols-2 gap-2 items-start">
                                    {level.sheets.map(sheet => <SheetRow key={sheet.id} sheet={sheet} />)}
                                </ul>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Achievements */}
            {profile.achievements.length > 0 && (
                <div className={`${CARD} col-span-2 md:col-span-4`}>
                    <div className="flex items-center justify-between mb-4">
                        <Label>Achievements</Label>
                        <span className="text-[11px] font-mono text-[var(--color-text-secondary)]">{profile.achievements.length} unlocked</span>
                    </div>
                    <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {profile.achievements.map(a => {
                            const badgeModel = getBadgeModel(a.id);
                            const share = holderShare(holderStats, a.id) ?? a.share ?? null;
                            const rarity: Rarity = share !== null ? rarityFromShare(share) : a.rarity;
                            return (
                                <li key={a.id} title={a.description} className="relative rounded-[9px] border border-[var(--color-line)] bg-black/40 overflow-hidden flex flex-col hover:border-[#E8C15A]/40 transition-[color,background-color,border-color,opacity,transform] group">
                                    <div className="relative aspect-square w-full min-h-[140px]">
                                        <Badge3D
                                            modelPath={badgeModel.modelPath}
                                            scale={badgeModel.scale}
                                            spin={badgeModel.spin}
                                            unlocked={true}
                                            compact
                                            fallbackSrc={getAchievementMeta(a.id)?.imageSrc}
                                        />
                                    </div>
                                    <div className="px-2.5 py-2 mt-auto border-t border-[var(--color-line)] bg-white/[0.04]">
                                        <div className="truncate text-xs font-medium text-white" title={a.name}>{a.name}</div>
                                        <div className={`text-[10px] font-mono mt-0.5 flex items-center justify-between gap-2 ${RARITY_TEXT[rarity]}`}>
                                            <span className="min-w-0 truncate">
                                            {rarity}
                                            {share !== null && <span className="text-[var(--color-text-secondary)] normal-case font-sans"> · {shareLabel(share)}</span>}
                                            </span>
                                            <button type="button" aria-label={`About ${a.name}`} onClick={() => setOpenBadge({ id: a.id, modelPath: badgeModel.modelPath, title: a.name, unlocked: true, rarity, earnedAt: [a.earnedAt], serial: a.serial, factory: a.factory, scale: badgeModel.scale })} className="shrink-0 cursor-pointer text-[11px] text-[var(--color-text-secondary)] transition-colors hover:text-[#E8C15A]">Details</button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
            {openBadge && <AchievementDetail badge={openBadge} onClose={() => setOpenBadge(null)} />}
        </div>
    );
}

// Codeforces rank colours, by rating.
function cfColor(rating?: number) {
    if (!rating) return 'text-[var(--color-text-secondary)]';
    if (rating >= 2400) return 'text-red-400';
    if (rating >= 2100) return 'text-orange-400';
    if (rating >= 1900) return 'text-violet-400';
    if (rating >= 1600) return 'text-blue-400';
    if (rating >= 1400) return 'text-cyan-400';
    if (rating >= 1200) return 'text-green-400';
    return 'text-zinc-400';
}

function Label({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className={`inline-flex items-center gap-1.5 ${LABEL}`}>
            {icon && <span className="text-[#E8C15A]">{icon}</span>}{children}
        </div>
    );
}

function Fact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
    return (
        <div className={wide ? 'col-span-2' : ''}>
            <dt className={LABEL}>{label}</dt>
            <dd className="mt-1 text-sm text-white break-words">{value}</dd>
        </div>
    );
}

function Socials({ socials, isOwner, onSaved }: { socials: SocialLinks; isOwner: boolean; onSaved: (s: SocialLinks) => void }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState<SocialLinks>(socials);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const shown = SOCIALS.filter(s => socials[s.key]);

    if (!isOwner && shown.length === 0) return null;

    const save = async () => {
        setSaving(true);
        setError('');
        try {
            const res = await fetch('/api/profile/socials', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ socials: draft }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) throw new Error(data?.error || 'Could not save your links');
            onSaved(data.socials);
            setEditing(false);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not save your links');
        } finally {
            setSaving(false);
        }
    };

    if (editing) {
        return (
            <div className="rounded-[9px] border border-[var(--color-line)] bg-black/20 p-3 space-y-2">
                <div className="flex items-center justify-between">
                    <span className={LABEL}>Your links</span>
                    <button type="button" onClick={() => { setEditing(false); setError(''); }} aria-label="Cancel"
                        className="p-1 rounded-md text-[var(--color-text-secondary)] hover:text-white hover:bg-white/[0.08] cursor-pointer"><X size={13} /></button>
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                    {SOCIALS.map(s => (
                        <label key={s.key} className="flex items-center gap-2 rounded-lg border border-[var(--color-line)] bg-white/[0.04] px-2.5 h-9 focus-within:border-[#E8C15A]/50">
                            <span className="w-16 shrink-0 text-[11px] text-[var(--color-text-secondary)]">{s.label}</span>
                            <input value={draft[s.key] || ''} onChange={e => setDraft(d => ({ ...d, [s.key]: e.target.value }))}
                                placeholder="username or link" dir="ltr"
                                className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder-white/20 focus:outline-none" />
                        </label>
                    ))}
                </div>
                {error && <div className="text-[11px] text-red-400">{error}</div>}
                <div className="flex justify-end">
                    <button type="button" onClick={save} disabled={saving}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--color-action)] text-xs font-medium text-black hover:bg-[var(--color-action-hover)] disabled:opacity-60 cursor-pointer">
                        {saving ? 'Saving…' : 'Save links'}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-2">
                <span className={LABEL}>Links</span>
                {isOwner && (
                    <button type="button" onClick={() => { setDraft(socials); setEditing(true); }}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--color-text-secondary)] hover:text-[#E8C15A] cursor-pointer">
                        {shown.length ? 'Edit' : 'Add your links'}
                    </button>
                )}
            </div>
            {shown.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                    {shown.map(s => (
                        <a key={s.key} href={s.url(socials[s.key]!)} target="_blank" rel="noopener noreferrer me"
                            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-[var(--color-line)] bg-white/[0.04] text-xs text-[var(--color-text-secondary)] hover:text-white hover:border-[#E8C15A]/40 transition-colors">
                            {s.label}
                        </a>
                    ))}
                </div>
            ) : (
                <div className="text-xs text-[var(--color-text-secondary)]">GitHub, LinkedIn, X and more. Only you see this prompt.</div>
            )}
        </div>
    );
}

function SheetRow({ sheet }: { sheet: PublicSheet }) {
    const [open, setOpen] = useState(false);
    const pct = sheet.total > 0 ? Math.min(100, Math.round((sheet.solved / sheet.total) * 100)) : 0;
    const done = sheet.total > 0 && sheet.solved >= sheet.total;

    return (
        <li className="rounded-[9px] border border-[var(--color-line)] bg-black/20">
            <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-left cursor-pointer">
                <span className="w-5 text-xs font-medium text-[#E8C15A]">{sheet.letter}</span>
                <span className="flex-1 min-w-0">
                    <span className="flex items-baseline justify-between gap-3">
                        <span className="text-xs font-medium text-white truncate">{sheet.name}</span>
                        <span className="text-[10px] font-mono text-[var(--color-text-secondary)] tabular-nums shrink-0">{sheet.solved}/{sheet.total}</span>
                    </span>
                    <span className="mt-1.5 block h-1 rounded-full bg-white/[0.08] overflow-hidden">
                        <span className={`block h-full rounded-full ${done ? 'bg-emerald-400' : 'bg-[#E8C15A]'}`} style={{ width: `${pct}%` }} />
                    </span>
                </span>
                <ChevronDown size={14} className={`text-[var(--color-text-secondary)] transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <ul className="flex flex-wrap gap-1.5 px-3 pb-3">
                    {sheet.problems.map(p => {
                        const chip = 'inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-line)] bg-white/[0.04] px-2 py-1 text-[11px] text-[var(--color-text-secondary)]';
                        return (
                            <li key={p.letter}>
                                {p.url ? (
                                    <a href={p.url} target="_blank" rel="noopener noreferrer" className={`${chip} hover:border-[#E8C15A]/40 hover:text-white transition-colors`}>
                                        <span className="font-medium text-[#E8C15A]">{p.letter}</span> {p.title}
                                    </a>
                                ) : (
                                    <span className={chip}><span className="font-medium text-[#E8C15A]">{p.letter}</span> {p.title}</span>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </li>
    );
}
