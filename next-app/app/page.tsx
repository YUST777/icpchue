import Landing from '@/components/landing/home/Landing';
import { getLandingStats } from '@/lib/services/landing-stats';

export const revalidate = 600;

export default async function Home() {
  return <Landing stats={await getLandingStats()} />;
}
