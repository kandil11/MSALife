import { sportsRequest, Tournament } from '@/lib/sports';
import TournamentList from '@/components/sports/TournamentList';
export const revalidate = 60;
export const dynamic = 'force-static';
export default async function TournamentsPage() {
  let tournaments: Tournament[] = [];
  let error = '';
  try { tournaments = await sportsRequest<Tournament[]>('tournaments', { next: { revalidate: 60 } }); }
  catch { error = 'Tournaments are temporarily unavailable. Please try again later.'; }
  return <TournamentList initial={tournaments} initialError={error} />;
}
