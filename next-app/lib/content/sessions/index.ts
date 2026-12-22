import type { ComponentType } from 'react';
import dynamic from 'next/dynamic';

/** The notes under each session's video, by camp and session. Kept apart from the list of sessions so a page that only lists them stays small. */
export const sessionNotes: Record<string, ComponentType> = {
    'level0-2027/welcome-cpp-basics': dynamic(() => import('./season2027/Level0Session1Content')),
    'level0-2027/conditions-and-loops': dynamic(() => import('./season2027/Level0Session2Content')),
    'level0-2027/contest-1-upsolve': dynamic(() => import('./season2027/Level0Contest1Content')),
    'level0-2027/arrays': dynamic(() => import('./season2027/Level0Session4Content')),
    'level0-2027/strings-and-functions': dynamic(() => import('./season2027/Level0Session5Content')),
    'level0-2027/complexity-and-adhoc': dynamic(() => import('./season2027/Level0Session6Content')),
    'level0-2027/stl': dynamic(() => import('./season2027/Level0Session7Content')),
    'level0-2027/stl-practice': dynamic(() => import('./season2027/Level0Session8Content')),
    'level0/data-types': dynamic(() => import('./Session1Content')),
    'level0/revision': dynamic(() => import('./Session4Content')),
    'level0/control-flow': dynamic(() => import('./Session3Content')),
    'level0/arrays-and-adhocs': dynamic(() => import('./Session6Content')),
    'level0/complexity': dynamic(() => import('./Session7Content')),
    'programming1/revision': dynamic(() => import('./Programming1Content').then((m) => m.FullRevisionContent)),
    'programming1/exam-training': dynamic(() => import('./Programming1Content').then((m) => m.ExamTrainingContent)),
    'level1/time-complexity': dynamic(() => import('./Session5Content')),
};
