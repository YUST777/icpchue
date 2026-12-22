'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { hash } from './ascii';
import { copy as t, features } from './content';
import { FEATURE_SHEET, featureArt } from './featureArt';
import { runSketch } from './sketch';
import styles from './landing.module.css';

const BLOCK = 46;

/** An invitation to other communities: one feature at a time on the left, its picture on the right. */
export default function Community() {
    const ref = useRef<HTMLCanvasElement>(null);
    const [slide, setSlide] = useState(0);
    const wanted = useRef(0);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        let shown = -1;
        let began = 0;
        return runSketch(canvas, FEATURE_SHEET, (g, time, family) => {
            if (shown !== wanted.current) {
                shown = wanted.current;
                began = time;
            }
            const age = time - began;
            featureArt[features[shown].art](g, age, family);
            // A new picture arrives block by block
            if (age > 0.5) return;
            g.fillStyle = '#000';
            for (let y = 0; y < FEATURE_SHEET.height; y += BLOCK) {
                for (let x = 0; x < FEATURE_SHEET.width; x += BLOCK) if (hash(x, y) > age * 2) g.fillRect(x, y, BLOCK, BLOCK);
            }
        }, 420);
    }, []);

    const open = (i: number) => {
        wanted.current = i;
        setSlide(i);
    };
    const { name, what } = features[slide];
    return (
        <section id="communities" className={`${styles.section} ${styles.screen}`}>
            <div className={styles.head}>
                <h2>{t.communityTitle}</h2>
                <a href={`mailto:contact@icpchue.com?subject=${encodeURIComponent(t.communitySubject)}`} className={styles.primary}>{t.communityButton}</a>
            </div>
            <div className={styles.community}>
                <div className={styles.slide}>
                    <div className={styles.feature} aria-live="polite">
                        <h3 key={name}>{name}</h3>
                        <p key={what}>{what}</p>
                    </div>
                    <div className={styles.steps}>
                        <button type="button" className={styles.next} onClick={() => open((slide + 1) % features.length)}>{t.next} <ArrowRight size={18} /></button>
                        <div role="group" aria-label={t.communityList}>
                            {features.map((feature, i) => <button key={feature.name} type="button" aria-label={feature.name} aria-pressed={i === slide} onClick={() => open(i)} />)}
                        </div>
                    </div>
                </div>
                <canvas ref={ref} aria-hidden className={styles.ascii} />
            </div>
        </section>
    );
}
