'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { API_GATEWAY_URL } from '@/lib/api';
import { CampusEventItem, RsvpSseEvent } from '@/lib/types';
import { useAuth } from './AuthContext';

interface LiveEventsClientProps {
  initialEvents: CampusEventItem[];
  dataSource: 'live' | 'fallback';
}

export function LiveEventsClient({ initialEvents }: LiveEventsClientProps) {
  const { user, token } = useAuth();
  const [events, setEvents] = useState<CampusEventItem[]>(initialEvents);
  const [liveConnected, setLiveConnected] = useState(false);
  const [liveFeed, setLiveFeed] = useState<RsvpSseEvent[]>([]);
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [clubName, setClubName] = useState('MSA Robotics & AI Society');
  const [location, setLocation] = useState('Building D · Auditorium');
  const [capacity, setCapacity] = useState(60);
  const [startTime, setStartTime] = useState('2026-12-28T13:00');
  const [endTime, setEndTime] = useState('2026-12-28T15:00');

  useEffect(() => {
    const stream = new EventSource(`${API_GATEWAY_URL}/api/rsvps/stream`);

    stream.onopen = () => setLiveConnected(true);
    stream.onerror = () => setLiveConnected(false);

    stream.onmessage = (msg) => {
      try {
        const payload: RsvpSseEvent = JSON.parse(msg.data);
        if (payload.type === 'heartbeat') return;

        setLiveFeed((prev) => [payload, ...prev].slice(0, 5));
        if (payload.eventId && typeof payload.rsvpCount === 'number') {
          setEvents((prev) =>
            prev.map((ev) =>
              ev._id === payload.eventId ? { ...ev, rsvpCount: payload.rsvpCount! } : ev,
            ),
          );
        }
      } catch {
        // ignore
      }
    };

    return () => stream.close();
  }, []);

  const handleRsvp = async (ev: CampusEventItem) => {
    setFeedback(null);
    if (!token) {
      setFeedback('Please sign in (top right) to reserve your seat.');
      return;
    }

    setBusyEventId(ev._id);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/rsvps`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventId: ev._id,
          eventTitle: ev.title,
          clubName: ev.clubName,
          eventCapacity: ev.capacity,
          studentName: user?.name,
          studentEmail: user?.email,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json?.message || 'Could not complete your reservation.');
      } else {
        const nextCount = json?.data?.rsvpCount ?? ev.rsvpCount + 1;
        setEvents((prev) =>
          prev.map((item) => (item._id === ev._id ? { ...item, rsvpCount: nextCount } : item)),
        );
        setFeedback(`You're registered for "${ev.title}"! See you there.`);
      }
    } catch {
      setFeedback('Could not reach campus events right now. Please try again in a moment.');
    } finally {
      setBusyEventId(null);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!token) {
      setFeedback('Sign in with a Club Organizer or Admin account to host an event.');
      return;
    }

    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          clubId: '675000000000000000000101',
          clubName,
          location,
          capacity: Number(capacity),
          startTime: new Date(startTime).toISOString(),
          endTime: new Date(endTime).toISOString(),
          category: 'Technology',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json?.message || 'Only Club Organizers and Admins can publish events.');
      } else {
        setEvents((prev) => [json.data, ...prev]);
        setCreateOpen(false);
        setTitle('');
        setDescription('');
        setFeedback(`"${json.data.title}" is now live on the MSA campus calendar!`);
      }
    } catch {
      setFeedback('Could not publish the event right now. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Subtle action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={`w-2 h-2 rounded-full ${liveConnected ? 'bg-emerald-500' : 'bg-slate-400'}`}
            aria-hidden="true"
          />
          <span>{liveConnected ? 'Live seat availability active' : 'Showing upcoming campus events'}</span>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Host an Event
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-secondary/30 bg-secondary/10 px-4 py-3 text-xs text-foreground flex items-center justify-between"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notice"
            className="p-1 hover:bg-muted rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Event Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {events.map((ev) => {
          const remaining = Math.max(0, ev.capacity - ev.rsvpCount);
          const fillPct = Math.min(100, Math.round((ev.rsvpCount / ev.capacity) * 100));
          const isFull = remaining === 0;

          return (
            <article
              key={ev._id}
              className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-secondary/60 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {ev.clubName}
                  </span>
                  <span className="text-[11px] font-medium text-secondary">
                    {ev.category}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-semibold leading-snug">{ev.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1.5 line-clamp-3">
                    {ev.description}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    {new Date(ev.startTime).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                    {' · '}
                    <Clock className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    {new Date(ev.startTime).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    {ev.location}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-border">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      Seats Available
                    </span>
                    <span className="font-medium tabular-nums">
                      {remaining} left{' '}
                      <span className="text-muted-foreground font-normal">
                        ({ev.rsvpCount}/{ev.capacity})
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isFull ? 'bg-destructive' : fillPct >= 80 ? 'bg-accent' : 'bg-secondary'
                      }`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isFull || busyEventId === ev._id}
                  onClick={() => handleRsvp(ev)}
                  className="w-full py-2.5 rounded-lg text-xs font-medium bg-primary text-on-primary hover:opacity-95 disabled:opacity-50 transition-opacity inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {isFull
                    ? 'Event Full'
                    : busyEventId === ev._id
                      ? 'Reserving...'
                      : 'Reserve Seat'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Live Campus Activity Feed */}
      {liveFeed.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-4 space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground">Recent Registrations</h3>
          <ul className="space-y-1.5 text-xs">
            {liveFeed.map((item, idx) => (
              <li
                key={`${item.timestamp}-${idx}`}
                className="flex items-center justify-between py-1 border-b border-border/60 last:border-0"
              >
                <span>
                  <strong>{item.studentName || 'A student'}</strong>{' '}
                  {item.type === 'rsvp_created' ? 'reserved a seat for' : 'cancelled their seat for'}{' '}
                  <span className="text-secondary font-medium">{item.eventTitle}</span>
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {item.seatsRemaining} left
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Host Event Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-event-title"
            className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="create-event-title" className="text-base font-semibold">
                Host a Campus Event
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Once published, students can immediately reserve seats and your event is shared to
              Campus Announcements.
            </p>
            <form onSubmit={handleCreateEvent} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Event Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="AI & Robotics Hands-On Workshop"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell students what to expect, who can attend, and what to bring..."
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Host Club</label>
                  <input
                    required
                    value={clubName}
                    onChange={(e) => setClubName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Total Seats</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Campus Location</label>
                <input
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Starts</label>
                  <input
                    type="datetime-local"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Ends</label>
                  <input
                    type="datetime-local"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-primary text-on-primary text-sm font-medium hover:opacity-95"
              >
                Publish Event
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
