'use client';

import { useEffect, useState } from 'react';
import styles from './landing.module.css';

const SOURCE = [
    '#include <bits/stdc++.h>',
    'using namespace std;',
    '',
    'int main() {',
    '    int n;',
    '    cin >> n;',
    '    long long sum = 0;',
    '    for (int i = 0; i < n; i++) {',
    '        long long x;',
    '        cin >> x;',
    '        sum += x;',
    '    }',
    '    cout << sum;',
    '}',
];
const TESTS = 24;

interface Labels { submit: string; running: string; accepted: string; tests: string; again: string; demo: string }

/** A pretend submission: the tests are drawn, nothing is sent to the judge. */
export default function JudgeDemo({ labels }: { labels: Labels }) {
    const [passed, setPassed] = useState(-1);
    const running = passed >= 0 && passed < TESTS;

    useEffect(() => {
        if (!running) return;
        const id = setTimeout(() => setPassed((p) => p + 1), 70);
        return () => clearTimeout(id);
    }, [passed, running]);

    return (
        <div className={styles.judge} dir="ltr">
            <div className={styles.judgeHead}>
                <span>sum.cpp</span>
                <span>C++17</span>
            </div>
            <pre className={styles.code}><code>{SOURCE.map((line, i) => <span key={i}>{line || ' '}</span>)}</code></pre>
            <div className={styles.verdict}>
                <div className={styles.tests} aria-hidden="true">
                    {Array.from({ length: TESTS }, (_, i) => <i key={i} data-ok={i < passed} />)}
                </div>
                <div className={styles.verdictRow}>
                    <p role="status">
                        {passed < 0 ? labels.demo
                            : running ? `${labels.running} ${passed + 1}`
                                : <><b>{labels.accepted}</b> {TESTS}/{TESTS} {labels.tests}</>}
                    </p>
                    <button type="button" className={styles.primary} disabled={running} onClick={() => setPassed(0)}>
                        {passed >= TESTS ? labels.again : labels.submit}
                    </button>
                </div>
            </div>
        </div>
    );
}
