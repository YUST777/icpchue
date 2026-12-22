import type { Metadata } from 'next';
import Recap from '@/components/recap/Recap';

export const metadata: Metadata = {
    title: { absolute: 'Your 2026 | ICPC HUE' },
    description: 'Your year of solving problems at ICPC HUE.',
    robots: { index: false },
};

export default function RecapPage() {
    return <Recap />;
}
