import type { Metadata } from 'next';
import Arena from '@/components/arena/Arena';

export const metadata: Metadata = {
    title: { absolute: 'Arena | ICPC HUE' },
    description: 'Challenge another member, solve to take their hearts, and win their flag.',
    robots: { index: false },
};

export default function ArenaPage() {
    return <Arena />;
}
