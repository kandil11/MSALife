'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthContext';
import { Team, sportsRequest, sportsWrite } from '@/lib/sports';

export default function TeamManager() {
  const { user, token } = useAuth();
  const organizer = user?.role === 'Admin' || user?.role === 'Vendor/Club Admin';
  const [teams, setTeams] = useState<Team[]>([]);
  const [message, setMessage] = useState('');
  const input = 'rounded-lg border border-border bg-background p-2 w-full';
  const refresh = async () => setTeams(await sportsRequest<Team[]>('teams', { cache: 'no-store' }));
  useEffect(() => {
    if (token) refresh().catch(() => setMessage('Unable to load teams.'));
  }, [token]);
  if (!token) return null;
  async function save(event: React.FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    if (!token) return;
    const data = new FormData(event.currentTarget);
    try {
      await sportsWrite('teams/' + id, 'PATCH', token, {
        name: data.get('name'), faculty: data.get('faculty'),
        roster: String(data.get('roster')).split(',').map(s => s.trim()).filter(Boolean),
      });
      await refresh();
      setMessage('Team updated.');
    } catch { setMessage('Unable to update team.'); }
  }
  async function archive(id: string) {
    if (!token) return;
    try { await sportsWrite('teams/' + id, 'DELETE', token); await refresh(); setMessage('Team archived.'); }
    catch { setMessage('Unable to archive team.'); }
  }
  return <section className="space-y-3">
    <h2 className="text-xl font-semibold">{organizer ? 'Manage teams' : 'My teams'}</h2>
    {message && <p role="status">{message}</p>}
    {teams.filter(t => organizer || t.captainId === user?.id).map(t =>
      <details key={t._id} className="rounded-xl border border-border bg-card p-4">
        <summary className="cursor-pointer font-medium">{t.name} · {t.tournamentName}</summary>
        <form onSubmit={e=>save(e,t._id)} className="grid gap-3 mt-3 sm:grid-cols-2">
          <label>Team name<input className={input} name="name" defaultValue={t.name} required /></label>
          <label>Faculty<input className={input} name="faculty" defaultValue={t.faculty} required /></label>
          <label className="sm:col-span-2">Roster (comma separated)<input className={input} name="roster" defaultValue={t.roster.join(', ')} /></label>
          <button className="rounded-lg bg-primary text-on-primary p-2">Save team</button>
          <button type="button" className="text-destructive" onClick={()=>archive(t._id)}>Archive team</button>
        </form>
      </details>)}
    {!teams.some(t => organizer || t.captainId === user?.id) && <p className="text-muted-foreground">No teams to manage yet.</p>}
  </section>;
}
