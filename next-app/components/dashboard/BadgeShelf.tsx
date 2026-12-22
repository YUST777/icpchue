'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { SideArt } from '@/components/dashboard/SideArt';
import { useAchievements } from '@/hooks/useAchievements';
import { ACHIEVEMENT_META, isPodiumId } from '@/lib/achievements/catalog';

const Badge3D = dynamic(() => import('@/components/3d/Badge3D'), { ssr: false });

const WEIGHT = { legendary: 3, rare: 2, common: 1 } as const;
const PLACES = ['1st', '2nd', '3rd'];
const MODEL: Record<string, string> = { welcome: 'WELCOME', 'rank1-march-2026': 'rank1_march' };
const SHOWN = 10;

/** A badge as a picture, and in 3D once `live`. It turns while pointed at. */
function ShelfBadge({ id, name, on, turn, live }: { id: string; name: string; on: boolean; turn: boolean; live: boolean }) {
    const [spin, setSpin] = useState(false);
    return (
        <Link href="/dashboard/achievements" title={name} aria-label={on ? name : `${name}, locked`} className="block h-full" onPointerEnter={() => setSpin(true)} onPointerLeave={() => setSpin(false)}>
            <span className="pointer-events-none block h-full">
                {live ? <Badge3D modelPath={`/3d/${MODEL[id] ?? id}.glb`} unlocked={on} spin={spin || turn} compact fit calm fallbackSrc={`/images/landing/badges/${id}.webp`} />
                    : <Image src={`/images/landing/badges/${id}.webp`} alt="" width={120} height={120} className={`h-full w-full object-contain ${on ? '' : 'opacity-40 grayscale'}`} />}
            </span>
        </Link>
    );
}

/** Your best badges at one size, then the next ones to get. The strip on the right counts them and opens the badges page. */
export function BadgeShelf({ signedIn }: { signedIn: boolean }) {
    const { achievements } = useAchievements(signedIn);
    const have = new Set(achievements.map((a) => a.achievement_id));
    const all = [
        ...Object.entries(ACHIEVEMENT_META).map(([id, meta]) => ({ id, name: meta.name, on: id === 'welcome' || have.has(id), weight: WEIGHT[meta.tier] })),
        ...PLACES.map((place, i) => ({ id: `podium-${i + 1}`, name: `Monthly ${place} place`, on: achievements.some((a) => isPodiumId(a.achievement_id) && a.achievement_id.endsWith(`-${i + 1}`)), weight: 3 })),
    ];
    const got = all.filter((b) => b.on).sort((a, b) => b.weight - a.weight);
    const shown = [...got, ...all.filter((b) => !b.on).sort((a, b) => a.weight - b.weight)].slice(0, SHOWN);

    // One badge turns at a time, so the shelf looks alive and stays light
    const [turning, setTurning] = useState(-1);
    // Models are heavy: wide screens get them after the page is ready, phones keep the pictures
    const [live, setLive] = useState(false);
    useEffect(() => {
        if (!matchMedia('(min-width: 1024px)').matches) return;
        const id = setTimeout(() => setLive(true), 1500);
        return () => clearTimeout(id);
    }, []);
    useEffect(() => {
        if (!live) return;
        const id = setInterval(() => setTurning((i) => (i + 1) % SHOWN), 3200);
        return () => clearInterval(id);
    }, [live]);

    return (
        <>
            <ul className="mr-[24%] grid h-full grid-cols-5 gap-2 max-lg:auto-rows-[60px] lg:mr-[21%] lg:grid-rows-2">
                {shown.map((b, i) => <li key={b.id} className="min-h-0"><ShelfBadge {...b} turn={i === turning} live={live} /></li>)}
            </ul>
            <Link href="/dashboard/achievements" title="All badges" aria-label={`Open all badges, ${got.length} of ${all.length} unlocked`} className="group absolute inset-y-0 right-0 w-[24%] focus-visible:-outline-offset-2 lg:w-[22%]">
                <SideArt kind="cup" text={signedIn ? String(got.length) : ''} wide />
            </Link>
        </>
    );
}
