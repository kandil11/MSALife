'use client';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '@/components/AuthContext';
import { Match, Tournament, Team, sportsRequest, sportsWrite } from '@/lib/sports';

const input = 'rounded-lg border border-border bg-background p-2 w-full';
export default function LiveScores() {
  const { user, token } = useAuth();
  const organizer = user?.role === 'Admin' || user?.role === 'Vendor/Club Admin';
  const [matches,setMatches] = useState<Match[]>([]);
  const [tournaments,setTournaments] = useState<Tournament[]>([]);
  const [teams,setTeams] = useState<Team[]>([]);
  const [selected,setSelected] = useState('');
  const [message,setMessage] = useState('Loading matches…');
  const [connected,setConnected] = useState(false);
  useEffect(()=>{
    let active = true;
    let generation = 0;
    const received = new Map<string, Match>();
    function merge(next: Match[]) {
      if (!active) return;
      setMatches(current => {
        const map = new Map(current.map(m=>[m._id,m]));
        for (const m of next) if (!map.has(m._id) || map.get(m._id)!.revision <= m.revision) map.set(m._id,m);
        return [...map.values()];
      });
    }
    async function snapshot() {
      const currentGeneration = ++generation;
      received.clear();
      try {
        const data = await sportsRequest<Match[]>('match-scores',{cache:'no-store'});
        if (!active || currentGeneration !== generation) return;
        const authoritative = new Map(data.map(match => [match._id, match]));
        for (const [id, match] of received) {
          const old = authoritative.get(id);
          if (!old || old.revision <= match.revision) authoritative.set(id, match);
        }
        setMatches([...authoritative.values()]);
        setMessage('');
      }
      catch { if(active) setMessage('Unable to load matches. Reconnecting…'); }
    }
    const wsUrl =
      process.env.NEXT_PUBLIC_SPORTS_WS_URL ||
      (typeof window !== 'undefined' && window.location.hostname === 'localhost'
        ? 'http://localhost:3503'
        : '');
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    const startPoll = () => {
      if (pollTimer || !active) return;
      pollTimer = setInterval(() => {
        if (active) void snapshot();
      }, 5000);
    };
    void snapshot().then(() => {
      if (!wsUrl && active) setConnected(true);
    });
    if (!wsUrl) {
      startPoll();
      return () => {
        active = false;
        if (pollTimer) clearInterval(pollTimer);
      };
    }
    const socket = io(wsUrl, { transports: ['websocket'], reconnectionAttempts: 2 });
    socket.on('connect',()=>{setConnected(true); socket.emit('score:subscribe','all',()=>{void snapshot();});});
    socket.on('disconnect',()=>{setConnected(false); startPoll();});
    socket.on('connect_error',()=>{setConnected(false); startPoll();});
    socket.on('score:updated',(match:Match)=>{
      const old=received.get(match._id);
      if (!old || old.revision <= match.revision) received.set(match._id,match);
      merge([match]);
    });
    return ()=>{active=false; if (pollTimer) clearInterval(pollTimer); socket.disconnect();};
  },[]);
  useEffect(()=>{if(organizer) Promise.all([sportsRequest<Tournament[]>('tournaments'), sportsRequest<Team[]>('teams')]).then(([t,s])=>{setTournaments(t);setTeams(s);}).catch(()=>setMessage('Unable to load teams.'));},[organizer]);
  async function schedule(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(!token)return;
    const data=Object.fromEntries(new FormData(event.currentTarget));
    try { await sportsWrite('match-scores','POST',token,{...data,kickoff:new Date(String(data.kickoff)).toISOString()}); setMessage('Match scheduled.'); }
    catch(error) {setMessage(String(error));}
  }
  async function update(event:React.FormEvent<HTMLFormElement>,match:Match) {
    event.preventDefault(); if(!token)return;
    const data=new FormData(event.currentTarget);
    try {const next=await sportsWrite<Match>('match-scores/'+match._id,'PATCH',token,{revision:match.revision, homeScore:Number(data.get('homeScore')), awayScore:Number(data.get('awayScore')), period:data.get('period'),status:data.get('status')});setMatches(old=>old.map(m=>m._id===next._id && m.revision<=next.revision?next:m));setMessage('Score saved.');}
    catch(error){setMessage(String(error));}
  }
  async function archive(match: Match) {
    if (!token) return;
    try {
      const next = await sportsWrite<Match>('match-scores/' + match._id, 'DELETE', token);
      setMatches(old => old.map(item => item._id === next._id ? next : item));
      setMessage('Match archived.');
    } catch { setMessage('Unable to archive match.'); }
  }
  return <section className="space-y-5">
    <div className="flex flex-wrap justify-between gap-2"><h1 className="text-3xl font-bold">Live scores</h1><span className="rounded-full bg-muted px-3 py-1 text-sm">{connected?'Live connection':'Connecting…'}</span></div>
    {message && <p role="status" className="rounded-lg bg-muted p-3">{message}</p>}
    {organizer && <form onSubmit={schedule} className="rounded-xl border border-border bg-card p-5 grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Schedule a match</h2>
      <label>Tournament<select required name="tournamentId" value={selected} onChange={e=>setSelected(e.target.value)} className={input}><option value="">Choose tournament</option>{tournaments.map(t=><option key={t._id} value={t._id}>{t.name}</option>)}</select></label>
      {['homeTeamId','awayTeamId'].map((name,i)=><label key={name}>{i?'Away team':'Home team'}<select required className={input} name={name}><option value="">Choose team</option>{teams.filter(t=>t.tournamentId===selected).map(t=><option key={t._id} value={t._id}>{t.name}</option>)}</select></label>)}
      <label>Kickoff<input required name="kickoff" type="datetime-local" className={input}/></label><button className="rounded-lg bg-primary text-on-primary p-2">Schedule match</button>
    </form>}
    <div className="grid gap-4 md:grid-cols-2">{matches.filter(m=>!m.archived).map(m=><article key={m._id} className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex justify-between gap-2 text-sm"><span className="text-muted-foreground">{m.tournamentName}</span><span className="capitalize font-semibold text-secondary">{m.status}</span></div>
      <div className="grid grid-cols-3 items-center gap-2 text-center"><span className="font-semibold">{m.homeTeamName}</span><span className="font-bold text-3xl tabular-nums">{m.homeScore} : {m.awayScore}</span><span className="font-semibold">{m.awayTeamName}</span></div>
      <p className="text-sm text-center text-muted-foreground">{m.period || new Date(m.kickoff).toLocaleString()}</p>
      {organizer && m.status!=='final' && <form key={m.revision} onSubmit={e=>update(e,m)} className="grid grid-cols-2 gap-2 border-t border-border pt-3">
        <label>Home score<input required type="number" min="0" max="999" name="homeScore" defaultValue={m.homeScore} className={input}/></label><label>Away score<input required type="number" min="0" max="999" name="awayScore" defaultValue={m.awayScore} className={input}/></label>
        <label>Period or minute<input name="period" defaultValue={m.period} className={input}/></label><label>Status<select name="status" defaultValue={m.status} className={input}>{(m.status==='scheduled'?['scheduled','live']:['live','final']).map(s=><option key={s}>{s}</option>)}</select></label>
        <button className="rounded-lg bg-primary text-on-primary p-2 col-span-2">Save score</button>
      </form>}
      {organizer && m.status==='scheduled' && <button className="text-destructive text-sm" onClick={()=>archive(m)}>Archive match</button>}
    </article>)}</div>
    {!matches.some(m=>!m.archived) && <p className="text-muted-foreground">No matches scheduled yet.</p>}
  </section>;
}
