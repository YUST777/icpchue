'use client';

import { useState } from 'react';
import Image from 'next/image';
import { getAchievementMeta } from '@/lib/achievements/catalog';
import type { HolderStats } from '@/lib/achievements/holder-stats';
import { RARITY_TEXT, holderShare, rarityFromShare, shareLabel } from '@/lib/achievements/rarity';
import { badges, copy as t } from './content';
import styles from './landing.module.css';

const PLACES = ['1st', '2nd', '3rd'];

/** Podium badges exist per month in the catalog, so the bare ones are described here. */
function describe(id: string) {
    const meta = getAchievementMeta(id);
    if (meta) return { name: meta.name, desc: meta.desc };
    const place = PLACES[Number(id.at(-1)) - 1];
    return { name: `${place} place`, desc: `Finished ${place} on the monthly Level 0 podium` };
}

const shelf = badges.map((id) => ({ id, ...describe(id) }));

/** All badges at one size. Pointing at one, or tapping it, says what it is for and how many members have it. */
export default function BadgeShelf({ holders }: { holders: HolderStats | null }) {
    const [active, setActive] = useState<(typeof shelf)[number] | null>(null);
    const share = active && holderShare(holders, active.id);
    const owners = active ? (holders?.counts[active.id] ?? 0) : 0;
    return (
        <div className={styles.badges}>
            <h3>{active ? active.name : t.badgesTitle}</h3>
            <p>{active ? active.desc : t.badgesNote}</p>
            <p className={styles.rarity}>
                {holders && share !== null && (
                    <>
                        <b className={`capitalize ${RARITY_TEXT[rarityFromShare(share)]}`}>{rarityFromShare(share)}</b>{' '}
                        {owners ? `${shareLabel(share)} of members have it (${owners} of ${holders.total})` : 'Nobody has it yet'}
                    </>
                )}
            </p>
            <ul onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}>
                {shelf.map((badge) => (
                    <li key={badge.id} data-active={badge === active} onPointerEnter={() => setActive(badge)}>
                        <Image src={`/images/landing/badges/${badge.id}.webp`} alt={`${badge.name}: ${badge.desc}`} width={84} height={84} loading="lazy" />
                    </li>
                ))}
            </ul>
        </div>
    );
}
