'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthContext';
import { SPORTS, Tournament, sportsRequest, sportsWrite } from '@/lib/sports';
import type { CampusEventItem } from '@/lib/types';

const input = 'rounded-lg border border-border bg-background p-2 w-full';
export default function TournamentList({ initial, initialError }: { initial: Tournament[]; initialError: string }) {
  const { token, user } = useAuth();
  const organizer = user?.role === 'Admin' || user?.role === 'Vendor/Club Admin';
  const [items,setItems] = useState(initial);
  const [sport,setSport] = useState('');
  const [status,setStatus] = useState('');
  const [message,setMessage] = useState(initialError);
  const [editing,setEditing] = useState<Tournament | null>(null);
  const [events,setEvents] = useState<CampusEventItem[]>([]);
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    if (organizer) sportsRequest<CampusEventItem[]>('events').then(setEvents).catch(() => setMessage('Campus events are currently unavailable.'));
  }, [organizer]);
  async function refresh() { setItems(await sportsRequest<Tournament[]>('tournaments', { cache:'no-store' })); }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!token) return;
    setBusy(true);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (!data.linkedEventId) delete data.linkedEventId;
    if (editing) delete data.sport;
    try {
      await sportsWrite('tournaments' + (editing ? '/' + editing._id : ''), editing ? 'PATCH' : 'POST', token, data);
      setEditing(null); await refresh(); setMessage('Tournament saved.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to save.'); }
    finally { setBusy(false); }
  }
  async function archive(id:string) {
    if (!token) return;
    try { await sportsWrite('tournaments/' + id, 'DELETE', token); await refresh(); setMessage('Tournament archived.'); }
    catch (error) { setMessage(String(error)); }
  }
  async function register(event:React.FormEvent<HTMLFormElement>, tournamentId:string) {
    event.preventDefault(); if (!token) return;
    const data = new FormData(event.currentTarget);
    try { await sportsWrite('teams','POST',token,{ tournamentId, name:data.get('name'), faculty:data.get('faculty'), roster:String(data.get('roster')).split(',').map(x=>x.trim()).filter(Boolean) }); setMessage('Team registered.'); }
    catch (error) { setMessage(String(error)); }
  }
  return <section className="space-y-5">
    <h1 className="text-3xl font-bold">Campus tournaments</h1>
    <p className="text-muted-foreground">Find your next competition and register your team.</p>
    {message && <p role="status" className="rounded-lg bg-muted p-3">{message}</p>}
    <div className="flex flex-wrap gap-3">
      <select aria-label="Sport" value={sport} onChange={e=>setSport(e.target.value)} className={input + ' max-w-48'}><option value="">All sports</option>{SPORTS.map(s=><option key={s}>{s}</option>)}</select>
      <select aria-label="Status" value={status} onChange={e=>setStatus(e.target.value)} className={input + ' max-w-48'}><option value="">All statuses</option>{['registration','active','finished'].map(s=><option key={s}>{s}</option>)}</select>
    </div>
    {organizer && <form key={editing?._id || 'new'} onSubmit={save} className="rounded-xl border border-border bg-card p-5 grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">{editing ? 'Edit tournament' : 'Create tournament'}</h2>
      <label>Name<input className={input} name="name" required defaultValue={editing?.name}/></label>
      {!editing && <label>Sport<select name="sport" className={input}>{SPORTS.map(s=><option key={s}>{s}</option>)}</select></label>}
      <label>Season<input className={input} name="season" required defaultValue={editing?.season}/></label>
      <label>Venue<input className={input} name="venue" required defaultValue={editing?.venue}/></label>
      <label>Description<textarea className={input} name="description" defaultValue={editing?.description}/></label>
      <label>Status<select name="status" className={input} defaultValue={editing?.status || 'registration'}>{['registration','active','finished'].map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Campus event<select className={input} name="linkedEventId"><option value="">No change / optional</option>{events.map(e=><option key={e._id} value={e._id}>{e.title}</option>)}</select></label>
      <button disabled={busy} className="rounded-lg bg-primary text-on-primary p-2">{busy ? 'Saving…' : 'Save tournament'}</button>
      {editing && <button type="button" onClick={()=>setEditing(null)}>Cancel edit</button>}
    </form>}
    <div className="grid gap-4 md:grid-cols-2">
      {items.filter(t=>(!sport || t.sport===sport) && (!status || t.status===status)).map(t=><article key={t._id} className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex justify-between gap-2"><span className="text-sm text-secondary font-medium">{t.sport}</span><span className="text-sm capitalize">{t.status}</span></div>
        <h2 className="text-xl font-semibold">{t.name}</h2><p className="text-muted-foreground">{t.venue} · {t.season}</p><p>{t.description}</p>
        {t.linkedEvent && <p className="rounded-lg bg-muted p-3 text-sm">Campus event: {t.linkedEvent.title} · {t.linkedEvent.location} · {new Date(t.linkedEvent.startTime).toLocaleDateString()}</p>}
        {organizer && <div className="flex gap-3"><button className="text-secondary" onClick={()=>setEditing(t)}>Edit</button><button className="text-destructive" onClick={()=>archive(t._id)}>Archive</button></div>}
        {t.status==='registration' && token && <details><summary className="cursor-pointer text-secondary">Register a team</summary><form onSubmit={e=>register(e,t._id)} className="space-y-2 mt-3">
          <label>Team name<input required name="name" className={input}/></label><label>Faculty<input required name="faculty" className={input}/></label><label>Roster (comma separated)<input required name="roster" className={input}/></label><button className="rounded-lg bg-primary text-on-primary p-2">Register team</button>
        </form></details>}
      </article>)}
    </div>
    {!items.filter(t=>(!sport || t.sport===sport) && (!status || t.status===status)).length && <p className="rounded-xl border border-border p-6 text-muted-foreground">No tournaments match your selection.</p>}
  </section>;
}
