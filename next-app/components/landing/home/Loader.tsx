'use client';

import { useEffect, useState } from 'react';
import { copy as t } from './content';
import styles from './landing.module.css';

const CELLS = 24;
/** Never hold the page back longer than this, whatever is still loading. */
const LIMIT = 4000;

/** Covers the page until its fonts and scripts are in. CSS removes it by itself if scripts never run. */
export default function Loader() {
    const [filled, setFilled] = useState(CELLS / 4);
    const [state, setState] = useState<'on' | 'leaving' | 'gone'>('on');

    useEffect(() => {
        let over = false;
        const timers: ReturnType<typeof setTimeout>[] = [];
        const finish = () => {
            if (over) return;
            over = true;
            setFilled(CELLS);
            timers.push(setTimeout(() => setState('leaving'), 160), setTimeout(() => setState('gone'), 620));
        };
        // This runs once the scripts are in, and everything below the first screen loads when it comes near
        document.fonts.ready.then(finish);
        timers.push(setTimeout(finish, LIMIT));
        return () => {
            over = true;
            timers.forEach(clearTimeout);
        };
    }, []);

    if (state === 'gone') return null;
    return (
        <div className={styles.loader} data-leaving={state === 'leaving'} role="status" aria-label={t.loading}>
            <p aria-hidden>
                <span>{'> g++ icpchue.cpp'}</span>
                [<b>{'#'.repeat(filled)}</b>{'.'.repeat(CELLS - filled)}] {String(Math.round((filled / CELLS) * 100)).padStart(3)}%
            </p>
        </div>
    );
}
