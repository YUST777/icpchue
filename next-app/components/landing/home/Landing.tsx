'use client';

import { useState } from 'react';
import Link from 'next/link';
import { DM_Sans, Geist_Mono } from 'next/font/google';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { LandingStats } from '@/lib/services/landing-stats';
import AsciiPhoto from './AsciiPhoto';
import BadgeShelf from './BadgeShelf';
import Board from './Board';
import Community from './Community';
import Footer from './Footer';
import Hero from './Hero';
import JudgeDemo from './JudgeDemo';
import Loader from './Loader';
import Logo from './Logo';
import SessionArt from './SessionArt';
import LiveField from './LiveField';
import WordBanner from './WordBanner';
import { announcement, copy, seasons, sessions } from './content';
import styles from './landing.module.css';

const sans = DM_Sans({ subsets: ['latin'], variable: '--lp-sans' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--lp-mono' });

export default function Landing({ stats }: { stats: LandingStats | null }) {
    const { isAuthenticated } = useAuth();
    const [year, setYear] = useState(seasons.length - 1);
    const [activePhoto, setActivePhoto] = useState('');
    const t = copy;

    const rows = seasons[year].entries;
    const active = rows.find((entry) => entry.photo === activePhoto) ?? rows.find((entry) => entry.photo === seasons[year].cover) ?? rows[0];

    return (
        <div className={`${styles.page} ${sans.variable} ${mono.variable}`} dir="ltr" lang="en">
            <Loader />
            <nav className={styles.nav}>
                <Link href="/"><Logo /></Link>
                <div className={styles.links}>
                    <a href="#log">{t.nav.log}</a>
                    <a href="#platform">{t.nav.platform}</a>
                    <a href="#communities">{t.nav.communities}</a>
                    {announcement && <a href="#announcement">{announcement.nav}</a>}
                </div>
                <Link href={isAuthenticated ? '/dashboard' : '/login'} className={styles.primary}>
                    {isAuthenticated ? t.nav.dashboard : t.nav.login}
                    <ArrowRight size={16} />
                </Link>
            </nav>

            <Hero />

            <main>
                <section id="log" className={styles.section}>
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

                {stats && <LiveField stats={stats} />}

                <section className={styles.section}>
                    <div className={styles.head}>
                        <h2>{t.teamsTitle}</h2>
                        <p>{t.teamsNote}</p>
                    </div>
                    <div className={styles.teams}>
                        {Array.from({ length: 16 }, (_, i) => (
                            <AsciiPhoto key={i} src={`/images/landing/teams/${String(i + 1).padStart(2, '0')}.webp`} alt={`${t.teamAlt} ${i + 1}`} cols={110} />
                        ))}
                    </div>
                </section>

                <section id="platform" className={styles.section}>
                    <div className={styles.head}>
                        <h2>{t.platformTitle}</h2>
                        <p>{t.platformNote}</p>
                    </div>
                    <div className={styles.platform}>
                        <JudgeDemo labels={t} />
                        <div className={styles.side}>
                            {stats && (
                                <ul className={styles.features}>
                                    {[
                                        [stats.problems, t.features.problems] as const,
                                        [stats.holders.total, t.features.members] as const,
                                        [stats.trainees, t.features.trainees] as const,
                                        [stats.submissions, t.features.submissions] as const,
                                    ].map(([value, name]) => <li key={name}><b>{value.toLocaleString('en-US')}</b><span>{name}</span></li>)}
                                </ul>
                            )}
                            <BadgeShelf holders={stats?.holders ?? null} />
                        </div>
                    </div>
                </section>

                <section className={styles.section}>
                    <div className={styles.head}>
                        <h2>{t.sessionsTitle}</h2>
                        <p>{t.sessionsNote}</p>
                    </div>
                    <ol className={styles.sessions} dir="ltr">
                        {sessions.map(({ title, length, picture }) => (
                            <li key={title}>
                                <SessionArt picture={picture} />
                                <strong>{title}</strong>
                                <span className={styles.mono}>{length}</span>
                            </li>
                        ))}
                    </ol>
                    <Link href="/sessions" className={styles.more}>{t.sessionsAll} <ArrowRight size={15} /></Link>
                </section>

                <Board />

                <Community />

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
