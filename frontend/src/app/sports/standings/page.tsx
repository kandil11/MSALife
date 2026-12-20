import { Match, Standing, Tournament, sportsRequest } from '@/lib/sports';
import Link from 'next/link';
import TeamManager from '@/components/sports/TeamManager';
export const dynamic = 'force-dynamic';
export default async function Standings({ searchParams }: { searchParams: Promise<{ tournament?: string }> }) {
  const { tournament } = await searchParams;
  try {
    const [tournaments, teams, matches] = await Promise.all([
      sportsRequest<Tournament[]>('tournaments', {cache:'no-store'}),
      sportsRequest<Standing[]>('teams/standings', {cache:'no-store'}),
      sportsRequest<Match[]>('match-scores', {cache:'no-store'}),
    ]);
    const rows = teams.filter(t=>!tournament || t.tournamentId===tournament);
    const fixtures = matches.filter(m=>!tournament || m.tournamentId===tournament);
    return <section className="space-y-6">
      <h1 className="text-3xl font-bold">Team standings</h1>
      <form className="flex gap-2 flex-wrap"><select aria-label="Tournament" name="tournament" defaultValue={tournament || ''} className="rounded-lg bg-card border border-border p-2"><option value="">All tournaments</option>{tournaments.map(t=><option key={t._id} value={t._id}>{t.name}</option>)}</select><button className="rounded-lg bg-primary text-on-primary px-4">Filter</button></form>
      <div className="overflow-x-auto rounded-xl border border-border bg-card"><table className="w-full text-sm text-left"><thead className="bg-muted"><tr>{['Team','Tournament','Wins','Losses','Draws'].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{rows.map(t=><tr key={t._id} className="border-t border-border"><td className="p-3 font-semibold">{t.name}</td><td className="p-3">{t.tournamentName}</td><td className="p-3">{t.wins}</td><td className="p-3">{t.losses}</td><td className="p-3">{t.draws}</td></tr>)}</tbody></table>{!rows.length && <p className="p-4 text-muted-foreground">No registered teams yet.</p>}</div>
      {[['Upcoming matches','scheduled'],['Previous results','final']].map(([title,status])=><div key={status} className="space-y-2"><h2 className="text-xl font-semibold">{title}</h2>{fixtures.filter(m=>m.status===status).map(m=><article key={m._id} className="rounded-lg bg-card border border-border p-4 flex flex-wrap justify-between gap-2"><span>{m.homeTeamName} {status==='final' ? m.homeScore+' – '+m.awayScore : 'vs.'} {m.awayTeamName}</span><span className="text-muted-foreground">{new Date(m.kickoff).toLocaleDateString()}</span></article>)}{!fixtures.some(m=>m.status===status) && <p className="text-muted-foreground">No matches yet.</p>}</div>)}
      <Link className="text-secondary" href="/sports/live">View live scores</Link>
      <TeamManager />
    </section>;
  } catch { return <section><h1 className="text-3xl font-bold">Team standings</h1><p role="alert" className="mt-4">Standings are temporarily unavailable.</p></section>; }
}
