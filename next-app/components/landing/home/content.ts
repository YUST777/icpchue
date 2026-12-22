import type { Look } from './person';
import type { featureArt } from './featureArt';
import type { Picture } from '@/components/ui/Art';

export interface LogEntry {
    date: string;
    title: string;
    note: string;
    result: string;
    unit: string;
    photo: string;
}

export interface Season {
    name: string;
    line: string;
    /** Photo shown before anyone picks an event */
    cover: string;
    entries: LogEntry[];
}

const img = (name: string) => `/images/landing/${name}.webp`;


/** The highlights of each training year, first to last. Figures come from the community reports and Codeforces standings. */
export const seasons: Season[] = [
    {
        name: '2025 / 26',
        line: 'Our first year: from a registration form to 16 teams at the ECPC.',
        cover: img('ecpc'),
        entries: [
            {
                date: '28 Nov 2025', photo: img('problem-page'),
                title: 'ICPC HUE launches',
                note: 'The first competitive programming community in the Faculty of AI. Our own online judge opened on 3 January.',
                result: '300+', unit: 'registered',
            },
            {
                date: '12 Mar 2026', photo: img('orientation-2026'),
                title: 'Our first Orientation Day',
                note: 'Our first event in person, with speakers from ACPC DU.',
                result: '5', unit: 'speakers',
            },
            {
                date: '7 Apr 2026', photo: img('first-contest'),
                title: 'The first ICPC HUE contest',
                note: 'Ibrahim Matar won, then Ahmed Waleed and Noha Kamal.',
                result: '3', unit: 'hours',
            },
            {
                date: '6 Aug 2026', photo: img('dcc'),
                title: 'DCC 2026 final, hosted at Horus',
                note: 'The first competitive programming contest in Damietta, run by ACPC DU with five communities.',
                result: '100+', unit: 'contestants',
            },
            {
                date: 'Aug 2026', photo: img('ecpc'),
                title: 'ECPC 2026 qualifiers, Alexandria',
                note: 'The first time Horus University competed. Our top team finished one problem short of qualifying.',
                result: '16', unit: 'teams',
            },
        ],
    },
    {
        name: '2026 / 27',
        line: 'Our second year: a mentor for every trainee, and weekly contests.',
        cover: img('orientation-hall'),
        entries: [
            {
                date: '17 Oct 2026', photo: img('orientation-hall'),
                title: 'Orientation Day, season 2027',
                note: 'A full hall, and 4,200 EGP in prizes for our top five ECPC teams.',
                result: '200+', unit: 'students',
            },
            {
                date: 'Oct – Dec 2026', photo: img('weekly-contests'),
                title: 'Weekly Level 0 contests',
                note: 'Five contests in our Codeforces group. The first drew 107 contestants.',
                result: '5', unit: 'contests',
            },
            {
                date: '27 Nov 2026', photo: img('pupil'),
                title: 'Ahmed Waleed reaches Pupil',
                note: 'From 465 to 1206 on Codeforces, up in every contest.',
                result: '+741', unit: 'rating',
            },
            {
                date: 'Dec 2026', photo: img('level1-contest'),
                title: 'Level 1 contest at ITI, Ras El Bar',
                note: 'We sent a team. ACPC DU ran the contest and ITI Damietta hosted it.',
                result: '3', unit: 'communities',
            },
            {
                date: '10 Dec 2026', photo: img('contest-5'),
                title: 'First offline Level 0 contest',
                note: '3 hours at the faculty, and a balloon for every first solve. Won by Team iq.',
                result: '7', unit: 'problems',
            },
        ],
    },
];

interface Announcement {
    /** Name in the top menu */
    nav: string;
    /** Drawn huge, one string per line. One or two short lines look best. */
    words: string[];
    effect: 'snow' | 'sparks';
    title: string;
    note: string;
    button: string;
    href: string;
}

/** The one thing to announce now. Edit this block to change it, or set it to null to hide the section and its menu link. */
export const announcement: Announcement | null = {
    nav: 'Winter Camp',
    words: ['WINTER', 'CAMP'],
    effect: 'snow',
    title: '26 January to 8 February 2027',
    note: '14 days of sessions and contests, built around the weak points we saw this term.',
    button: 'Join ICPC HUE',
    href: '/register',
};

/** `look` picks the silhouette: plain, short, long (hair) or hijab. The board stands in the middle with balloons, mentors on both sides. */
export const board: { name: string; role: string; look: Look; }[] = [
    { name: 'Noha Kamal', role: 'Co-Head of Tech, mentor', look: 'plain' },
    { name: 'AbdelRahman Mohsen', role: 'President', look: 'plain' },
    { name: 'Ahmed Waleed', role: 'Tech Head, mentor', look: 'plain' },
    { name: 'Youssef Mohamed', role: 'Co-President, Head of Media, platform developer', look: 'plain' },
    { name: 'Mostafa Kamal', role: 'Head of HR, mentor', look: 'plain' },
];
export const mentors: typeof board = [
    { name: 'Basel Mohammad', role: 'Mentor', look: 'plain' },
    { name: 'Abdallah Shata', role: 'Mentor', look: 'plain' },
    { name: 'Ahmed Ashraf', role: 'Mentor', look: 'plain' },
    { name: 'Mohamed Gabr', role: 'Mentor', look: 'plain' },
];

/** What the contest is, then the way of one member to it, first step to last. */
export const path = [
    { name: 'The contest', title: 'What is the ICPC?', what: 'The biggest programming contest for university students in the world. Three teammates share one computer for five hours. The team that solves the most problems wins.' },
    { name: 'Hello World', title: 'You start from zero', what: 'You write your first program in C++. Nobody expects you to know anything.' },
    { name: 'Level 0', title: 'You learn the language', what: 'Conditions, loops, arrays, strings and functions. Live sessions, a sheet to practise on, and a contest to test yourself.' },
    { name: 'Level 1', title: 'You learn the tools', what: 'The STL and the algorithms that turn a slow answer into a fast one.' },
    { name: 'Level 2', title: 'You solve the hard ones', what: 'Graphs, trees and dynamic programming: the problems that decide who wins.' },
    { name: 'ECPC', title: 'You compete for Horus', what: 'The ECPC is the ICPC of Egypt. Your team sits against universities from all over the country, and the best go on to the Arab and African championship.' },
];

export const questions = [
    { ask: 'Do I need experience?', answer: 'No. Level 0 starts at your first line of C++, and a mentor follows you from there.' },
    { ask: 'Is it free?', answer: 'Yes. The training and the platform are free.' },
    { ask: 'Can other faculties join?', answer: 'Yes. Any Horus University student can join, from any faculty.' },
    { ask: 'What if I miss a session?', answer: 'It is recorded. Every session stays in the library, split into chapters.' },
    { ask: 'How do I start?', answer: 'Press Join ICPC HUE, confirm your university email, and fill in one form.' },
];

/** What another community gets with the platform, one slide each. */
export const features: { name: string; what: string; art: keyof typeof featureArt }[] = [
    { name: 'Online judge', what: 'Members write code in the browser, submit, and get a verdict next to the problem.', art: 'judge' },
    { name: 'Ready curriculum', what: 'Hundreds of problems in ordered sheets, starting from the first line of C++.', art: 'curriculum' },
    { name: 'Mentor dashboards', what: 'Each mentor sees their own trainees and who needs help.', art: 'mentor' },
    { name: 'Recorded sessions', what: 'Lessons stay on the site, split into chapters to watch again.', art: 'sessions' },
    { name: 'Leaderboards', what: 'Rankings by month, by sheet and all time.', art: 'leaderboard' },
    { name: 'Badges and streaks', what: '45 badges, and daily streaks that keep people coming back.', art: 'badges' },
    { name: 'Your community', what: 'You bring the people, we bring the platform.', art: 'yours' },
];

export const sessions: { title: string; length: string; picture: Picture }[] = [
    { title: 'C++ basics', length: '1:33:19', picture: 'basics' },
    { title: 'Conditions & loops', length: '1:34:28', picture: 'loops' },
    { title: 'Contest #1 upsolve', length: '1:12:42', picture: 'upsolve' },
    { title: 'Arrays & frequency arrays', length: '1:56:28', picture: 'arrays' },
    { title: 'Strings & functions', length: '1:44:58', picture: 'strings' },
    { title: 'Complexity & prefix sums', length: '2:17:27', picture: 'prefix' },
    { title: 'STL containers', length: '2:52:23', picture: 'containers' },
    { title: 'STL practice', length: '2:07:05', picture: 'practice' },
];

/** Art in /images/landing/badges is trimmed, so every badge fills the same box. */
export const badges = [
    'podium-1', 'podium-2', 'podium-3', 'ecpc-2026', 'rank1-march-2026',
    'cf-newbie', 'cf-pupil', 'cf-specialist', 'cf-expert', 'cf-candidate-master', 'cf-master', 'cf-international-master',
    'cf-grandmaster', 'cf-international-grandmaster', 'cf-legendary-grandmaster',
    'solved-5', 'solved-25', 'solved-50', 'solved-75', 'solved-100', 'solved-150', 'solved-250',
    'sheet-1', 'sheet-2', 'sheet-3', 'sheet-4', 'sheet-5', 'sheet-6', 'sheet-7',
    'streak-3', 'streak-7', 'streak-14', 'streak-30', 'streak-60', 'disciplined-7', 'disciplined-program',
    'welcome', 'hello-world', 'comeback', 'mentor', 'instructor', 'dev', 'github-star', 'year-2026', 'year-2027',
];

export const copy = {
    nav: { path: 'The path', platform: 'Platform', log: 'What we did', questions: 'Questions', login: 'Sign in', dashboard: 'Dashboard' },
    eye: 'The Eye of Horus drawn in blue code characters. It looks where you point.',
    pause: 'Pause animation', play: 'Play animation',
    h1: 'Competitive programming at Horus University.',
    lede: 'We are students who teach students to solve problems with code, from the first line of C++ to the ECPC, the national university contest.',
    join: 'Join ICPC HUE', see: 'See how it works',
    pathTitle: 'From zero to the ECPC', pathNote: 'Click a stop to walk there.',
    questionsTitle: 'Before you join',
    solve: {
        open: 'Solve one now', back: 'Back to the demo',
        title: 'Handshakes', story: 'There are n people in a room. Everyone shakes hands with everyone else exactly once. How many handshakes is that?',
        output: 'Answer', examples: [['2', '1'], ['4', '6'], ['5', '10']],
        hint: 'Write one line of C++ that uses n. We run it on 24 tests, up to a billion people.',
        placeholder: 'your answer', input: 'Your answer, a C++ expression that uses n',
        ready: 'Finish line 7, then submit.',
        compile: 'Compilation error.', compileHint: 'Use n, numbers, + - * / % and brackets.',
        wrong: 'Wrong answer on test', crash: 'Runtime error on test', expected: 'expected', got: 'got',
        won: 'Solved.',
        more: (problems?: number) => (problems ? `${problems} more are waiting` : 'More are waiting'),
    },
    logTitle: 'What we did', logHint: 'Move over the photo to see through it.',
    season: 'Season',
    live: {
        group: 'Live numbers',
        solutions: { tab: 'Solutions', label: 'accepted solutions so far.', note: 'Each mark below is one of them.' },
        members: { tab: 'Members', label: 'members on the site.', note: 'Each mark below is one account.' },
        lines: { tab: 'Lines of code', label: 'lines of code submitted by members.', note: 'Each mark below is 100 lines.' },
        submissions: { tab: 'Submissions', label: 'submissions since we launched.', note: 'How it grew over the last 90 days, day by day.' },
        practice: { tab: 'Hours of practice', label: 'hours spent solving on the site.', note: 'Each mark below is one hour.' },
    },
    teamsTitle: '16 teams at ECPC 2026', teamsNote: 'In our first year. Horus University had never sent one before.', teamAlt: 'ECPC 2026 team',
    platformTitle: 'You practise on our own judge', platformNote: 'Students built it. Read a problem, write the code, get a verdict, all on one page.',
    submit: 'Submit', running: 'Running test', accepted: 'Accepted', tests: 'tests passed', again: 'Submit again', demo: 'Try it. This one is a demo.',
    features: { problems: 'problems across three levels', trainees: 'trainees with a mentor' },
    badgesTitle: '45 badges to earn', badgesNote: 'For solving, streaks, finishing sheets and climbing on Codeforces.',
    sessionsTitle: 'You learn it live, with us', sessionsNote: 'Level 0 this season: eight sessions, all recorded.', sessionsAll: 'Session library',
    boardTitle: 'Meet our team', boardNote: 'Pick someone to meet them.', boardAll: 'One family',
    communityTitle: 'Have a community? Bring it here.',
    communityButton: 'Talk to us', communitySubject: 'Our community on ICPC HUE',
    communityList: 'Features', next: 'Next',
    loading: 'Loading',
    announcement: 'Announcement',
    keys: 'Three keyboard keys marked C++, ICPC and </>, drawn in code characters and turning over water.',
    footer: [
        { name: 'Site', links: [['The path', '#path'], ['Platform', '#platform'], ['What we did', '#log'], ['Sessions', '/sessions'], ['Devlog', '/devlog']] },
        { name: 'Join', links: [['Create an account', '/register'], ['Apply', '/apply'], ['For communities', '#communities'], ['Sign in', '/login']] },
        { name: 'Legal', links: [['Help', '/help'], ['Privacy', '/privacy'], ['Terms', '/terms'], ['Security', '/security.txt']] },
    ],
    follow: 'Follow',
    legal: 'A student community at Horus University, Egypt. Not affiliated with or endorsed by the global ICPC organization (icpc.global).',
} as const;
