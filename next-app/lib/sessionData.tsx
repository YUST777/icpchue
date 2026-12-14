import React from 'react';
import Session1Content from './content/sessions/Session1Content';
import Session3Content from './content/sessions/Session3Content';
import Session4Content from './content/sessions/Session4Content';
import Session5Content from './content/sessions/Session5Content';
import Session6Content from './content/sessions/Session6Content';
import Session7Content from './content/sessions/Session7Content';
import { FullRevisionContent, ExamTrainingContent } from './content/sessions/Programming1Content';
import Level0Session1Content from './content/sessions/season2027/Level0Session1Content';
import Level0Session2Content from './content/sessions/season2027/Level0Session2Content';
import Level0Contest1Content from './content/sessions/season2027/Level0Contest1Content';
import Level0Session4Content from './content/sessions/season2027/Level0Session4Content';
import Level0Session5Content from './content/sessions/season2027/Level0Session5Content';
import Level0Session6Content from './content/sessions/season2027/Level0Session6Content';
import Level0Session7Content from './content/sessions/season2027/Level0Session7Content';
import Level0Session8Content from './content/sessions/season2027/Level0Session8Content';

// --- Data Definitions ---

export interface Session {
    id: number;
    campSlug: string;
    number: string;
    displayNumber: string;
    slug: string;
    title: string;
    desc: string;
    description: string;
    tag: string;
    thumbnail?: string;
    videoId?: string;
    content?: React.ReactNode;
}

export const SEASONS = ['2027', '2026'] as const;
export type Season = (typeof SEASONS)[number];
export const CURRENT_SEASON: Season = '2027';

export interface Camp {
    slug: string;
    title: string;
    description: string;
    image: string;
    sessions: Session[];
    publicVisible?: boolean;
    dashboardVisible?: boolean;
    /** Training season the camp belongs to; shown under that tab on /dashboard/sessions. */
    season: Season;
}

export const camps: Camp[] = [
    {
        slug: "level0-2027",
        season: '2027',
        title: "Level 0",
        description: "Season 2027 beginner track: C++ from your first program to problem solving, every Saturday.",
        image: '/images/lessons/levels_camp/level0-2027/cover.webp',
        publicVisible: false,
        dashboardVisible: true,
        sessions: [
            {
                id: 101,
                campSlug: 'level0-2027',
                number: '1',
                displayNumber: '01',
                slug: 'welcome-cpp-basics',
                tag: 'Fundamentals',
                title: 'Welcome to ICPC HUE & C++ Basics',
                desc: 'How the season works, our tools (icpchue.com, VS Code, Codeforces), and your first C++: input/output, data types, overflow, ASCII, operators and conditions.',
                description: 'Our rules, our tools and your first C++ code. Set up your accounts, learn input/output, variables and data types, avoid the two classic Wrong Answers (overflow and ASCII), and solve your first problems.',
                thumbnail: '/images/lessons/levels_camp/level0-2027/session01.webp',
                videoId: 'hqJqxZxsqTM',
                content: <Level0Session1Content />
            },
            {
                id: 102,
                campSlug: 'level0-2027',
                number: '2',
                displayNumber: '02',
                slug: 'conditions-and-loops',
                tag: 'Control Flow',
                title: 'Conditions & Loops in C++',
                desc: 'Reading competitive programming problems, if/else conditions, ternary operator, switch-case, and all loop constructs (for, while, do-while), break/continue, and live problem solving.',
                description: 'Master conditional logic and repetition in C++. We cover problem statement reading, if/else and ternary conditions, switch statements, for/while/do-while loops, loop control flow, and step-by-step problem solving on Codeforces.',
                thumbnail: '/images/lessons/levels_camp/level0-2027/session02.webp',
                videoId: 'fHp72ASCTp0',
                content: <Level0Session2Content />
            },
            {
                id: 103,
                campSlug: 'level0-2027',
                number: '3',
                displayNumber: '03',
                slug: 'contest-1-upsolve',
                tag: 'Upsolve',
                title: 'Contest #1 Upsolve',
                desc: 'Detailed solutions and walkthrough for Contest #1 on Codeforces (Group contest 728330).',
                description: 'Full upsolve and step-by-step editorial for Level 0 Contest #1. Learn the problem-solving approaches, edge cases, and submit your accepted solutions on Codeforces.',
                thumbnail: '/images/lessons/levels_camp/level0-2027/session03.webp',
                videoId: 'zuNtjjPQaik',
                content: <Level0Contest1Content />
            },
            {
                id: 104,
                campSlug: 'level0-2027',
                number: '4',
                displayNumber: '04',
                slug: 'arrays',
                tag: 'Data Structures',
                title: 'Arrays & Frequency Arrays in C++',
                desc: 'What an array is, memory layout, initialization and built-in functions, frequency arrays for fast counting in O(N + M), 2D grids (matrices), and common beginner traps.',
                description: 'Master 1D and 2D arrays in C++. We cover memory layout, direct indexing, built-in functions (sort, reverse, accumulate), the frequency array technique for fast counting, 2D matrix traversal, and critical traps to avoid.',
                thumbnail: '/images/lessons/levels_camp/level0-2027/session04.webp',
                videoId: 'RhO1RuZH9oc',
                content: <Level0Session4Content />
            },
            {
                id: 105,
                campSlug: 'level0-2027',
                number: '5',
                displayNumber: '05',
                slug: 'strings-and-functions',
                tag: 'Strings & Functions',
                title: 'Strings & Functions in C++',
                desc: 'Text as character arrays, reading with getline and cin.ignore, built-in string methods and concatenation, writing reusable functions, pass by value vs reference, passing arrays, and overloading.',
                description: 'Master strings and functions in C++. Learn how strings connect to arrays, handle line reading and stream ignores, use built-in algorithms (sort, reverse, find, substr), design modular user-defined functions, master pass-by-reference (&), and return multiple values using vectors.',
                thumbnail: '/images/lessons/levels_camp/level0-2027/session05.webp',
                videoId: 'b-JcRuuuAPE',
                content: <Level0Session5Content />
            },
            {
                id: 106,
                campSlug: 'level0-2027',
                number: '6',
                displayNumber: '06',
                slug: 'complexity-and-adhoc',
                tag: 'Complexity & Ad-hoc',
                title: 'Time Complexity & Ad-hoc Techniques',
                desc: 'Functions output game, avoiding TLE with prefix sums for O(1) range queries, difference arrays for O(1) range updates, and solving Array Manipulation & Karen and Coffee.',
                description: 'Master time complexity and essential ad-hoc techniques. Practice tracing functions, build prefix sum arrays for O(1) range sum queries, use difference arrays for O(1) range updates, and combine both to solve Karen & Coffee (CF 816B) and Array Manipulation.',
                thumbnail: '/images/lessons/levels_camp/level0-2027/session06.webp',
                videoId: 'npkFBEMhgOs',
                content: <Level0Session6Content />
            },
            {
                id: 107,
                campSlug: 'level0-2027',
                number: '7',
                displayNumber: '07',
                slug: 'stl',
                tag: 'STL',
                title: 'Standard Template Library (STL)',
                desc: 'Iterators and the core containers: vector, deque, list, pair, stack, queue and priority_queue, with output tracing examples.',
                description: 'Learn the C++ Standard Template Library: how iterators work, and when to use vector, deque, list, pair, stack, queue and priority_queue, with their complexities and output tracing examples.',
                thumbnail: '/images/lessons/levels_camp/level0-2027/session07.webp',
                videoId: 'fQgZqGe1hl4',
                content: <Level0Session7Content />
            },
            {
                id: 108,
                campSlug: 'level0-2027',
                number: '8',
                displayNumber: '08',
                slug: 'stl-practice',
                tag: 'STL',
                title: 'C++ STL Containers & Practice Problems',
                desc: 'Iterators, then four solved problems: 8 neighbors, variable-length lists, collapsing adjacent equal elements and running maximum.',
                description: 'Practice the C++ STL: iterators, grid direction arrays, a vector of vectors, a vector used as a stack and a running maximum filter, each with its solution and complexity.',
                thumbnail: '/images/lessons/levels_camp/level0-2027/session08.webp',
                videoId: 'PIk9vA8pE3U',
                content: <Level0Session8Content />
            },
        ],
    },
    {
        slug: "level0",
        season: '2026',
        title: "Level 0",
        description: "Fundamental C++ concepts including Data Types, I/O, Control Flow, and Loops.",
        image: '/images/lessons/levels_camp/level0/cover.webp',
        publicVisible: false,
        dashboardVisible: true,
        sessions: [
            {
                id: 1,
                campSlug: 'level0',
                number: '1',
                displayNumber: '01',
                slug: 'data-types',
                tag: 'Fundamentals',
                title: 'Data Types & I/O',
                desc: 'Fundamentals of C++ Input/Output streams, arithmetic operators, and understanding basic data types and their limits.',
                description: 'Master the basics of C++, input/output streams, and understand how data is stored in memory. Essential first steps for any competitive programmer.',
                thumbnail: '/images/lessons/levels_camp/level0/datatypes.webp',
                videoId: 'OdCXSAkK67o',
                content: <Session1Content />
            },
            {
                id: 4,
                campSlug: 'level0',
                number: '2',
                displayNumber: '02',
                slug: 'revision',
                tag: 'Revision',
                title: 'Revision ( I/O & Data Types / Control Flow / Loops )',
                desc: 'Comprehensive review covering all previous topics with 3 practice problems to solidify your understanding.',
                description: 'Comprehensive review of all previous topics with 3 practice problems to solidify your understanding.',
                thumbnail: '/images/lessons/levels_camp/level0/revision.webp',
                videoId: 'l6khncveTSQ',
                content: <Session4Content />
            },
            {
                id: 3,
                campSlug: 'level0',
                number: '3',
                displayNumber: '03',
                slug: 'control-flow',
                tag: 'Control Flow',
                title: 'Control Flow',
                desc: 'Mastering decision making with if-else statements, switch cases, and understanding program flow control.',
                description: 'Master conditional statements, logical operators, and control flow patterns. Learn when to use if/else vs switch, and optimize your decision-making code.',
                thumbnail: '/images/lessons/levels_camp/level0/control-flow.webp',
                videoId: 'rHtlbb5vzGw',
                content: <Session3Content />
            },
            {
                id: 8,
                campSlug: 'level0',
                number: '4',
                displayNumber: '04',
                slug: 'functions',
                tag: 'Fundamentals',
                title: 'Functions',
                desc: 'Mastering functions in C++, understanding scope, parameters, and modular programming.',
                description: 'Learn how to write modular code using functions. covering scope, pass-by-value vs pass-by-reference, and organizational best practices.',
                thumbnail: '/images/lessons/levels_camp/level0/functions.webp',
                videoId: 'YZwuGGKkEAw',
            },
            {
                id: 9,
                campSlug: 'level0',
                number: '5',
                displayNumber: '05',
                slug: 'recursion',
                tag: 'Fundamentals',
                title: 'Recursion',
                desc: 'Understanding recursion in C++, base cases, and recursive programming techniques.',
                description: 'Dive into recursion. Learn how functions can call themselves, understand base cases, and solve complex problems using recursive techniques.',
                thumbnail: '/images/lessons/approval/recursion.webp',
                videoId: 'J62YFhg6TIE',
            },
            {
                id: 10,
                campSlug: 'level0',
                number: '6',
                displayNumber: '06',
                slug: 'arrays-and-adhocs',
                tag: 'Data Structures',
                title: 'Arrays and Ad-Hocs',
                desc: 'Introduction to 1D/2D arrays and strategies for solving ad-hoc problems.',
                description: 'Learn how to store multiple values using arrays in C++ and develop logical thinking to tackle ad-hoc problems effectively.',
                thumbnail: '/images/lessons/levels_camp/level0/arrays-adhocs.webp',
                videoId: 'SnTv1TB0m5c',
                content: <Session6Content />
            },
            {
                id: 11,
                campSlug: 'level0',
                number: '7',
                displayNumber: '07',
                slug: 'complexity',
                tag: 'Analysis',
                title: 'Complexity',
                desc: 'Introduction to time complexity analysis, Big-O notation, and estimating runtime from problem constraints.',
                description: 'Learn how to analyze the efficiency of your code using Big-O notation. Understand common complexities and how to pick the right approach based on input constraints.',
                thumbnail: '/images/lessons/levels_camp/level0/complexity.png',
                videoId: 'JRc6-BQcXx4',
                content: <Session7Content />
            },
            {
                id: 12,
                campSlug: 'level0',
                number: '8',
                displayNumber: '08',
                slug: 'contest-3',
                tag: 'Contest',
                title: 'Contest #3',
                desc: 'Live contest session — solve problems under time pressure and review solutions.',
                description: 'Recording of Contest #3. Practice solving competitive programming problems under real contest conditions with post-contest solution review.',
                thumbnail: '/images/lessons/levels_camp/level0/contest3.png',
                videoId: 'FLXhYfYyFA4',
            },
        ]
    },
    {
        slug: "programming1",
        season: '2026',
        title: "Programming 1 Camp",
        description: "Master the basics of Programming 1.",
        image: '/images/lessons/pro1/pro1camp.webp',
        publicVisible: true,
        dashboardVisible: true,
        sessions: [
            {
                id: 6,
                campSlug: 'programming1',
                number: '1',
                displayNumber: '01',
                slug: 'revision',
                tag: 'Programming 1',
                title: 'Full Revision',
                desc: 'Comprehensive revision of Programming 1 concepts.',
                description: 'Comprehensive revision of Programming 1 concepts.',
                thumbnail: '/images/lessons/pro1/revison.webp',
                videoId: 'BmYVF9TytVc',
                content: <FullRevisionContent />
            },
            {
                id: 7,
                campSlug: 'programming1',
                number: '2',
                displayNumber: '02',
                slug: 'exam-training',
                tag: 'Programming 1',
                title: 'Exam Training',
                desc: 'Live exam training session recording.',
                description: 'Recording of the live exam training session covering problem solving strategies.',
                thumbnail: '/images/lessons/pro1/examtraining.webp',
                videoId: 'H2Wbb5zSEjU',
                content: <ExamTrainingContent />
            }
        ]
    },
    {
        slug: "level1",
        season: '2026',
        title: "Level 1",
        description: "Advanced topics for competitive programming.",
        image: '/images/lessons/levels_camp/level1/cover.webp',
        publicVisible: false,
        dashboardVisible: true,
        sessions: [
            {
                id: 5,
                campSlug: 'level1',
                number: '1',
                displayNumber: '01',
                slug: 'time-complexity',
                tag: 'Intermediate',
                title: 'Time Complexity',
                desc: 'Introduction to Algorithms, Instructions, and Time Complexity analysis (O(n), O(1), O(n²)).',
                description: 'Introduction to Algorithms, Instructions, and Time Complexity. Learn O(n), O(1), and O(n²) analysis with practical examples.',
                thumbnail: '/images/lessons/levels_camp/level1/complexity.webp',
                videoId: 'e5X7oPMRxf8',
                content: <Session5Content />
            },
            {
                id: 13,
                campSlug: 'level1',
                number: '2',
                displayNumber: '02',
                slug: 'stl1',
                tag: 'Data Structures',
                title: 'STL 1',
                desc: 'Standard Template Library 1 - Vector, Pair, Set, Map, and basic C++ containers.',
                description: 'Master the basics of C++ Standard Template Library (STL). Learn how to use vectors, pairs, sets, and maps to solve competitive programming problems efficiently.',
                thumbnail: '/images/lessons/levels_camp/level1/stl1.webp',
                videoId: 'dlqBFgRwCBU',
            },
        ]
    },
];
