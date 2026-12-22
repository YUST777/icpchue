'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Art from '@/components/ui/Art';
import { useAuth } from '@/contexts/AuthContext';
import type { LandingStats } from '@/lib/services/landing-stats';
import AsciiPhoto from './AsciiPhoto';
import Board from './Board';
import Community from './Community';
import Footer from './Footer';
import Hero from './Hero';
import Loader from './Loader';
import Logo from './Logo';
import LiveField from './LiveField';
import Path from './Path';
import Platform from './Platform';
import Questions from './Questions';
import WordBanner from './WordBanner';
import { announcement, copy, seasons, sessions } from './content';
import styles from './landing.module.css';

export default function Landing({ stats }: { stats: LandingStats | null }) {
    const { isAuthenticated } = useAuth();
    const [year, setYear] = useState(seasons.length - 1);
    const [activePhoto, setActivePhoto] = useState('');
    const t = copy;

    const rows = seasons[year].entries;
    const active = rows.find((entry) => entry.photo === activePhoto) ?? rows.find((entry) => entry.photo === seasons[year].cover) ?? rows[0];

    return (
        <div className={styles.page} dir="ltr" lang="en">
            <Loader />
            <nav className={styles.nav}>
                <Link href="/"><Logo /></Link>
                <div className={styles.links}>
                    <a href="#path">{t.nav.path}</a>
                    <a href="#platform">{t.nav.platform}</a>
                    <a href="#log">{t.nav.log}</a>
                    <a href="#questions">{t.nav.questions}</a>
                    {announcement && <a href="#announcement">{announcement.nav}</a>}
                </div>
                <Link href={isAuthenticated ? '/dashboard' : '/login'} className={styles.primary}>
                    {isAuthenticated ? t.nav.dashboard : t.nav.login}
                    <ArrowRight size={16} />
                </Link>
            </nav>

            <Hero />

            <main>
                {/* The order answers a newcomer: where does this go, how do I learn, where do I practise,
                    does it work, who runs it, what about me, what now */}
                <Path />

                <section className={`${styles.section} ${styles.screen}`}>
                    <div className={styles.head}>
                        <h2>{t.sessionsTitle}</h2>
                        <p>{t.sessionsNote}</p>
                    </div>
                    <ol className={`${styles.sessions} ${styles.grow}`} dir="ltr">
                        {sessions.map(({ title, length, picture }) => (
                            <li key={title}>
                                <Art picture={picture} />
                                <strong>{title}</strong>
                                <span className={styles.mono}>{length}</span>
                            </li>
                        ))}
                    </ol>
                    <Link href="/sessions" className={styles.more}>{t.sessionsAll} <ArrowRight size={15} /></Link>
                </section>

                <Platform stats={stats} />

                {stats && <LiveField stats={stats} />}

                <section id="log" className={`${styles.section} ${styles.screen}`}>
                    <div className={styles.head}>
                        <h2>{t.logTitle}</h2>
                        <p>{seasons[year].line}</p>
                    </div>
                    <div className={styles.years} role="group" aria-label={t.season}>
                        {seasons.map((season, i) => (
                            <button key={season.name} type="button" aria-pressed={i === year} onClick={() => setYear(i)}>
                                <span>{t.season}</span>
                                <b>{season.name}</b>
                            </button>
                        ))}
                    </div>
                    <div className={styles.log}>
                        <div className={styles.table}>
                            <ul>
                                {rows.map((entry) => (
                                    <li key={entry.photo} data-active={entry === active}>
                                        <button
                                            type="button"
                                            className={styles.row}
                                            aria-pressed={entry === active}
                                            onClick={() => setActivePhoto(entry.photo)}
                                            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActivePhoto(entry.photo); }}
                                            onFocus={() => setActivePhoto(entry.photo)}
                                        >
                                            <span className={styles.mono}>{entry.date}</span>
                                            <span><strong>{entry.title}</strong><em>{entry.note}</em></span>
                                            <span className={styles.result}><b>{entry.result}</b> {entry.unit}</span>
                                        </button>
                                        {entry === active && <AsciiPhoto src={entry.photo} alt={entry.title} cols={110} className={styles.inlinePhoto} />}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className={styles.preview}>
                            <AsciiPhoto src={active.photo} alt={active.title} cols={150} />
                            <p><b>{active.title}</b><span>{t.logHint}</span></p>
                        </div>
                    </div>
                </section>

                <section className={`${styles.section} ${styles.screen}`}>
                    <div className={styles.head}>
                        <h2>{t.teamsTitle}</h2>
                        <p>{t.teamsNote}</p>
                    </div>
                    <div className={`${styles.teams} ${styles.grow}`}>
                        {Array.from({ length: 16 }, (_, i) => (
                            <AsciiPhoto key={i} src={`/images/landing/teams/${String(i + 1).padStart(2, '0')}.webp`} alt={`${t.teamAlt} ${i + 1}`} cols={110} />
                        ))}
                    </div>
                </section>

                <Board />

                <Community />

                <Questions />

                {announcement && (
                    <section id="announcement" className={styles.camp}>
                        <WordBanner words={announcement.words} effect={announcement.effect} />
                        <div className={styles.campText}>
                            <div>
                                <span className={styles.tag}>{t.announcement}</span>
                                <h2>{announcement.title}</h2>
                                <p>{announcement.note}</p>
                            </div>
                            <Link href={announcement.href} className={styles.primary}>{announcement.button}</Link>
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    );
}
