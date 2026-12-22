'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { LandingStats } from '@/lib/services/landing-stats';
import { hash } from './ascii';
import BadgeShelf from './BadgeShelf';
import { copy as t } from './content';
import { TESTS, judge, type Verdict } from './solve';
import styles from './landing.module.css';

const DEMO = [
    '#include <bits/stdc++.h>', 'using namespace std;', '', 'int main() {', '    int n;', '    cin >> n;', '    long long sum = 0;',
    '    for (int i = 0; i < n; i++) {', '        long long x;', '        cin >> x;', '        sum += x;', '    }', '    cout << sum;', '}',
];
const SOLVE = ['#include <iostream>', 'using namespace std;', '', 'int main() {', '    long long n;', '    cin >> n;'];

/** Squares of the change between demo and problem: when each one closes, and a few in blue. */
const SQUARES = Array.from({ length: 24 * 9 }, (_, i) => ({
    '--wait': `${Math.round(hash(i % 24, Math.floor(i / 24)) * 180 + (i % 24) * 7)}ms`,
    ...(hash(i, 7) > 0.86 && { '--tint': hash(i, 3) > 0.5 ? '#16305f' : '#2f78f0' }),
}) as React.CSSProperties);
/** Every square is closed at this moment, and all are open again at the end. */
const CLOSED = 400;
const OPEN = 820;

/** The platform on one screen. A button turns it from a demo into a small problem the visitor solves for real. */
export default function Platform({ stats }: { stats: LandingStats | null }) {
    const [solving, setSolving] = useState(false);
    const [wiping, setWiping] = useState(false);
    const [answer, setAnswer] = useState('');
    const [passed, setPassed] = useState(-1);
    const [verdict, setVerdict] = useState<Verdict>({ kind: 'ok' });
    const input = useRef<HTMLInputElement>(null);

    /** Tests to run before the verdict shows. */
    const last = verdict.kind === 'ok' ? TESTS.length : verdict.kind === 'compile' ? 0 : verdict.test - 1;
    const running = passed >= 0 && passed < last;
    const done = passed >= 0 && !running;

    useEffect(() => {
        if (!running) return;
        const id = setTimeout(() => setPassed((p) => p + 1), 60);
        return () => clearTimeout(id);
    }, [passed, running]);

    const submit = () => {
        setVerdict(solving ? judge(answer) : { kind: 'ok' });
        setPassed(0);
    };
    const swap = () => {
        if (wiping) return;
        setWiping(true);
        setTimeout(() => {
            setSolving(!solving);
            setPassed(-1);
            setVerdict({ kind: 'ok' });
        }, CLOSED);
        setTimeout(() => {
            setWiping(false);
            // Phones would open the keyboard over the problem
            if (!solving && window.matchMedia('(hover: hover)').matches) input.current?.focus({ preventScroll: true });
        }, OPEN);
    };

    const failed = done && verdict.kind !== 'ok';
    const status = passed < 0 ? (solving ? t.solve.ready : t.demo)
        : running ? `${t.running} ${passed + 1}`
            : verdict.kind === 'ok' ? <><b>{t.accepted}</b> {TESTS.length}/{TESTS.length} {t.tests}</>
                : verdict.kind === 'compile' ? <><b data-bad>{t.solve.compile}</b> {t.solve.compileHint}</>
                    : <><b data-bad>{verdict.kind === 'crash' ? t.solve.crash : t.solve.wrong} {verdict.test}</b> n = {String(verdict.n)}: {t.solve.expected} {String(verdict.want)}{verdict.got !== undefined && `, ${t.solve.got} ${String(verdict.got)}`}</>;

    return (
        <section id="platform" className={`${styles.section} ${styles.screen}`}>
            <div className={styles.head}>
                <div>
                    <h2>{t.platformTitle}</h2>
                    <p>{t.platformNote}</p>
                </div>
                <button type="button" className={styles.next} aria-pressed={solving} onClick={swap}>{solving ? t.solve.back : t.solve.open}</button>
            </div>
            <div className={`${styles.platform} ${styles.grow}`}>
                {wiping && <div aria-hidden className={styles.wipe}>{SQUARES.map((style, i) => <i key={i} style={style} />)}</div>}
                <form className={styles.judge} onSubmit={(e) => { e.preventDefault(); if (!running) submit(); }}>
                    <div className={styles.judgeHead}>
                        <span>{solving ? 'handshakes.cpp' : 'sum.cpp'}</span>
                        <span>C++17</span>
                    </div>
                    <div className={styles.code}>
                        {(solving ? SOLVE : DEMO).map((line, i) => <span key={i}>{line || ' '}</span>)}
                        {solving && (
                            <>
                                <span className={styles.blank}>
                                    {'    cout << '}
                                    <input ref={input} value={answer} maxLength={200} onChange={(e) => { setAnswer(e.target.value); setPassed(-1); }} placeholder={t.solve.placeholder} aria-label={t.solve.input} autoComplete="off" autoCapitalize="none" spellCheck={false} />
                                    ;
                                </span>
                                <span>{'}'}</span>
                            </>
                        )}
                    </div>
                    <div className={styles.verdict}>
                        <div className={styles.tests} aria-hidden="true">
                            {TESTS.map((n, i) => <i key={String(n)} data-ok={i < passed} data-bad={failed && i === last} />)}
                        </div>
                        <div className={styles.verdictRow}>
                            <p role="status">{status}</p>
                            <button type="submit" className={styles.primary} disabled={running || (solving && !answer.trim())}>{done && !solving ? t.again : t.submit}</button>
                        </div>
                    </div>
                </form>
                {solving ? (
                    <div className={styles.problem}>
                        <h3>{t.solve.title}</h3>
                        <p>{t.solve.story}</p>
                        <table>
                            <thead><tr><th scope="col">n</th><th scope="col">{t.solve.output}</th></tr></thead>
                            <tbody>{t.solve.examples.map(([n, out]) => <tr key={n}><td>{n}</td><td>{out}</td></tr>)}</tbody>
                        </table>
                        <p className={styles.after}>
                            {done && verdict.kind === 'ok'
                                ? <><b>{t.solve.won}</b> <Link href="/register">{t.solve.more(stats?.problems)} <ArrowRight size={16} /></Link></>
                                : t.solve.hint}
                        </p>
                    </div>
                ) : (
                    <div className={styles.side}>
                        {stats && (
                            <ul className={styles.features}>
                                {([[stats.problems, t.features.problems], [stats.trainees, t.features.trainees]] as const).map(([value, name]) => <li key={name}><b>{value.toLocaleString('en-US')}</b><span>{name}</span></li>)}
                            </ul>
                        )}
                        <BadgeShelf holders={stats?.holders ?? null} />
                    </div>
                )}
            </div>
        </section>
    );
}
