import type { Metadata } from 'next';
import WelcomeForm from './WelcomeForm';

export const metadata: Metadata = { title: 'Welcome', robots: { index: false } };

export default function WelcomePage() {
    return <WelcomeForm />;
}
