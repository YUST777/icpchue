/** What the pop-up asks about. A new name asks everyone again. */
export const FEEDBACK_TOPIC = 'update-2027';
export const MOODS = ['love', 'okay', 'bad'] as const;
export type Mood = (typeof MOODS)[number];
export const MOOD_NAME: Record<Mood, string> = { love: 'Love it', okay: 'It is okay', bad: 'Not for me' };
export const MESSAGE_MAX = 1000;
