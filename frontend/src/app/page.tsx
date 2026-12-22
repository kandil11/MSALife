'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Calendar,
  Compass,
  MapPin,
  MessageSquare,
  Search,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
  UtensilsCrossed,
  Vote,
} from 'lucide-react';
import { API_GATEWAY_URL, SAMPLE_CLUBS, SAMPLE_EVENTS } from '@/lib/api';
import { CampusEventItem, ClubItem, RsvpSseEvent } from '@/lib/types';

const STUDENT_SERVICES = [
  {
    name: 'Clubs & Events',
    tagline: 'Student Societies & Live RSVPs',
    description:
      'Discover official MSA student societies, reserve seats at workshops and pitch nights, and track availability live.',
    icon: Calendar,
    href: '/events',
    span: 'lg:col-span-2',
    accent: 'from-emerald-600/15 to-amber-500/10',
  },
  {
    name: 'Food Court',
    tagline: 'Skip the Line · Campus Pickup',
    description: 'Browse campus outlets, explore menus, and track your pickup order live.',
    icon: UtensilsCrossed,
    href: '/food-court',
    span: 'lg:col-span-1',
    accent: 'from-amber-500/15 to-orange-500/5',
  },
  {
    name: 'Campus Community',
    tagline: 'Channels & Announcements',
    description: 'Join faculty channels, chat with classmates, and read official campus updates.',
    icon: MessageSquare,
    href: '/community/channels',
    span: 'lg:col-span-1',
    accent: 'from-teal-500/15 to-emerald-500/5',
  },
  {
    name: 'Sports & Rec',
    tagline: 'Intramural Tournaments',
    description: 'Follow MSA faculty teams, standings, and live intramural match scores.',
    icon: Trophy,
    href: '/sports',
    span: 'lg:col-span-1',
    accent: 'from-emerald-500/15 to-lime-500/5',
  },
  {
    name: 'Campus Marketplace',
    tagline: 'Student-to-Student',
    description: 'Buy and sell textbooks, calculators, and drafting kits safely on campus.',
    icon: ShoppingBag,
    href: '/marketplace',
    span: 'lg:col-span-1',
    accent: 'from-yellow-500/15 to-amber-500/5',
  },
  {
    name: 'Polls & Feedback',
    tagline: 'Your Student Voice',
    description: 'Vote in Student Union polls and upvote ideas in the Campus Suggestion Box.',
    icon: Vote,
    href: '/polls',
    span: 'lg:col-span-1',
    accent: 'from-emerald-600/10 to-teal-500/10',
  },
  {
    name: 'Lost & Found',
    tagline: 'Campus Security Desks',
    description:
      'Report missing items or browse items turned in at Building G, Library, and Gate 1 security desks.',
    icon: Search,
    href: '/lost-and-found',
    span: 'lg:col-span-2',
    accent: 'from-amber-600/10 to-emerald-600/10',
  },
];

/**
 * CSR (Client-Side Rendering) — Asymmetric Prestige Bento Grid Home Dashboard
 */
export default function DashboardHomePage() {
  const [clubs, setClubs] = useState<ClubItem[]>(SAMPLE_CLUBS);
  const [events, setEvents] = useState<CampusEventItem[]>(SAMPLE_EVENTS);
  const [liveConnected, setLiveConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<RsvpSseEvent | null>(null);

  useEffect(() => {
    fetch(`${API_GATEWAY_URL}/api/clubs`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (Array.isArray(json?.data) && json.data.length > 0) setClubs(json.data);
      })
      .catch(() => {});

    fetch(`${API_GATEWAY_URL}/api/events`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (Array.isArray(json?.data) && json.data.length > 0) setEvents(json.data);
      })
      .catch(() => {});

    const stream = new EventSource(`${API_GATEWAY_URL}/api/rsvps/stream`);
    stream.onopen = () => setLiveConnected(true);
    stream.onerror = () => setLiveConnected(false);
    stream.onmessage = (msg) => {
      try {
        const data: RsvpSseEvent = JSON.parse(msg.data);
        if (data.type !== 'heartbeat') {
          setLastUpdate(data);
          if (data.eventId && typeof data.rsvpCount === 'number') {
            setEvents((prev) =>
              prev.map((ev) =>
                ev._id === data.eventId ? { ...ev, rsvpCount: data.rsvpCount! } : ev,
              ),
            );
          }
        }
      } catch {
        // ignore
      }
    };

    return () => stream.close();
  }, []);

  const totalSeatsFilled = events.reduce((acc, ev) => acc + ev.rsvpCount, 0);
  const totalCapacity = events.reduce((acc, ev) => acc + ev.capacity, 0);
  const openSeats = Math.max(0, totalCapacity - totalSeatsFilled);

  return (
    <div className="space-y-8">
      {/* Row 1: Asymmetric 12-Col Hero + Live Campus Pulse Bento */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main Editorial Hero (8 cols) */}
        <div className="lg:col-span-8 msa-hero-surface relative overflow-hidden rounded-3xl p-7 sm:p-10 text-white border border-primary/30 shadow-lg flex flex-col justify-between min-h-[300px]">
          <div
            data-gsap="float"
            className="pointer-events-none absolute -right-14 -top-14 h-64 w-64 rounded-full bg-[#d4af37]/25 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -left-16 -bottom-16 h-56 w-56 rounded-full bg-[#22c55e]/15 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative space-y-4">
            <div
              data-gsap="hero"
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-[#f3ce6b]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#f3ce6b]" aria-hidden="true" />
              October University for Modern Sciences &amp; Arts
            </div>

            <h1
              data-gsap="hero"
              className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1]"
            >
              MSA Campus Life,{' '}
              <span className="text-[#f3ce6b] italic font-normal">Reimagined.</span>
            </h1>

            <p data-gsap="hero" className="text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
              Your unified student hub for societies, live event seats, food pickup, intramural
              sports, campus polls, and community channels.
            </p>
          </div>

          <div data-gsap="hero" className="relative flex flex-wrap items-center gap-3 pt-6">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#d4af37] text-[#0d1d18] text-xs sm:text-sm font-semibold hover:bg-[#e5c14c] transition-colors shadow-sm"
            >
              Explore Campus Events
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href="/clubs"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/10 text-white text-xs sm:text-sm font-medium hover:bg-white/20 transition-colors"
            >
              Browse Student Clubs
            </Link>
          </div>
        </div>

        {/* Live Campus Pulse Bento Column (4 cols) */}
        <div
          data-gsap="bento"
          className="lg:col-span-4 rounded-3xl border border-border bg-card p-6 flex flex-col justify-between gap-5 shadow-sm"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-secondary">
                Campus Pulse
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    liveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-500'
                  }`}
                  aria-hidden="true"
                />
                Live Today
              </span>
            </div>

            <div className="rounded-2xl bg-muted/70 p-4 border border-border/70">
              <p className="text-xs text-muted-foreground">Open Event Seats Right Now</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-display text-4xl font-bold text-primary dark:text-foreground tabular-nums">
                  {openSeats}
                </span>
                <span className="text-xs text-muted-foreground">
                  across {events.length} upcoming events
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Quick Actions
            </p>
            {[
              { href: '/elearning', label: 'E-Learning Deadlines & Reminders', icon: BellRing },
              { href: '/food-court', label: 'Order Food Court Pickup', icon: UtensilsCrossed },
              { href: '/polls', label: 'Vote in Student Polls', icon: Vote },
              { href: '/community/chat', label: 'Join Faculty Channels', icon: MessageSquare },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-border/80 bg-background/60 hover:border-secondary hover:bg-muted/60 transition-colors text-xs font-medium"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-3.5 h-3.5 text-primary dark:text-secondary" aria-hidden="true" />
                    {action.label}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {lastUpdate && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5 text-xs flex items-center justify-between">
          <span>
            <strong>Just now:</strong> {lastUpdate.studentName} reserved a spot at{' '}
            <strong>{lastUpdate.eventTitle}</strong> ({lastUpdate.seatsRemaining} seats left)
          </span>
          <span className="font-mono text-muted-foreground">
            {new Date(lastUpdate.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
      )}

      {/* Row 2: Asymmetric 5/7 Bento — Stats + Happening Soon */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 2x2 Snapshot Bento (5 cols) */}
        <div data-gsap="bento" className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="bento-card rounded-2xl border border-border bg-card p-5 flex flex-col justify-between">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary dark:text-secondary flex items-center justify-center">
              <Users className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold tabular-nums">{clubs.length}</p>
              <p className="text-xs font-medium mt-0.5">Active Clubs</p>
              <p className="text-[11px] text-muted-foreground">All MSA faculties</p>
            </div>
          </div>

          <div className="bento-card rounded-2xl border border-border bg-card p-5 flex flex-col justify-between">
            <div className="w-9 h-9 rounded-xl bg-accent/15 text-secondary flex items-center justify-center">
              <Calendar className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold tabular-nums">{events.length}</p>
              <p className="text-xs font-medium mt-0.5">Upcoming Events</p>
              <p className="text-[11px] text-muted-foreground">Workshops &amp; talks</p>
            </div>
          </div>

          <div className="bento-card rounded-2xl border border-border bg-card p-5 flex flex-col justify-between">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold tabular-nums">{totalSeatsFilled}</p>
              <p className="text-xs font-medium mt-0.5">Seats Reserved</p>
              <p className="text-[11px] text-muted-foreground">Live registration</p>
            </div>
          </div>

          <div className="bento-card rounded-2xl border border-border bg-card p-5 flex flex-col justify-between">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary dark:text-secondary flex items-center justify-center">
              <Compass className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold tabular-nums">7</p>
              <p className="text-xs font-medium mt-0.5">Campus Services</p>
              <p className="text-[11px] text-muted-foreground">Live &amp; connected</p>
            </div>
          </div>
        </div>

        {/* Happening Soon Panel (7 cols) */}
        <div className="lg:col-span-7 rounded-3xl border border-border bg-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-secondary">
                Campus Calendar
              </p>
              <h2 className="text-xl font-bold mt-0.5">Happening Soon at MSA</h2>
            </div>
            <Link
              href="/events"
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div data-gsap="bento" className="space-y-3">
            {events.slice(0, 3).map((ev) => {
              const remaining = Math.max(0, ev.capacity - ev.rsvpCount);
              const pct = Math.min(100, Math.round((ev.rsvpCount / Math.max(1, ev.capacity)) * 100));
              return (
                <Link
                  key={ev._id}
                  href="/events"
                  className="bento-card block rounded-2xl border border-border/80 bg-background/60 p-4 hover:border-secondary"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-secondary">{ev.clubName}</span>
                      <h3 className="text-sm font-semibold truncate mt-0.5">{ev.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-primary dark:text-secondary" aria-hidden="true" />
                        {new Date(ev.startTime).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}{' '}
                        · {ev.location}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary tabular-nums">
                      {remaining} left
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Row 3: Asymmetric 7-Service Bento Directory */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-secondary">
              Campus Directory
            </p>
            <h2 className="text-2xl font-bold mt-0.5">Explore All 7 MSA Services</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Designed for daily student life across every faculty.
          </p>
        </div>

        <div data-gsap="bento" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {STUDENT_SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <Link
                key={service.name}
                href={service.href}
                className={`bento-card group relative overflow-hidden rounded-3xl border border-border bg-card p-6 flex flex-col justify-between gap-5 hover:border-secondary ${service.span}`}
              >
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${service.accent} opacity-60 group-hover:opacity-100 transition-opacity`}
                  aria-hidden="true"
                />
                <div className="relative space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-card border border-border shadow-sm flex items-center justify-center text-primary dark:text-secondary">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="w-8 h-8 rounded-full border border-border bg-card/80 flex items-center justify-center text-muted-foreground group-hover:text-secondary group-hover:border-secondary transition-colors">
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                      {service.tagline}
                    </p>
                    <h3 className="font-display text-xl font-bold mt-0.5">{service.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed max-w-lg">
                      {service.description}
                    </p>
                  </div>
                </div>

                <div className="relative pt-3 border-t border-border/70 flex items-center justify-between text-xs font-semibold text-primary dark:text-secondary">
                  <span>Open {service.name}</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
