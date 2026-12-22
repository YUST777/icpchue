'use client';

import { useEffect, useRef } from 'react';
import { copy as t, questions } from './content';
import { runSketch, type Draw } from './sketch';
import styles from './landing.module.css';

const mark: Draw = (g, time, family) => {
    const lift = Math.sin(time * 1.3) * 8;
    g.save();
    g.translate(200, 238);
    g.rotate(Math.sin(time * 0.7) * 0.05);
    g.font = `700 470px ${family}`;
    const shade = g.createLinearGradient(-130, 0, 130, 0);
    shade.addColorStop(0, 'rgb(0 0 255)');
    shade.addColorStop(1, 'rgb(0 0 120)');
    g.fillStyle = shade;
    g.fillText('?', 0, lift * 0.4);
    g.restore();
};

/** What people ask before they join. Plain answers, one open at a time. */
export default function Questions() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        return runSketch(canvas, { width: 400, height: 460 }, mark, 300);
    }, []);

    return (
        <section id="questions" className={`${styles.section} ${styles.screen}`}>
            <div className={styles.questions}>
                <div>
                    <h2>{t.questionsTitle}</h2>
                    {questions.map(({ ask, answer }, i) => (
                        <details key={ask} name="questions" open={i === 0}>
                            <summary>{ask}</summary>
                            <p>{answer}</p>
                        </details>
                    ))}
                </div>
                <canvas ref={ref} aria-hidden className={styles.ascii} />
            </div>
        </section>
    );
}
