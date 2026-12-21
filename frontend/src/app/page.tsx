'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  Compass,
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
    description: 'Discover student societies, RSVP to workshops, and track live seat availability.',
    icon: Calendar,
    status: 'available' as const,
    href: '/events',
  },
  {
    name: 'Food Court',
    description: 'Browse campus outlets, order ahead for pickup, and follow your order status.',
    icon: UtensilsCrossed,
    status: 'available' as const,
    href: '/food-court',
  },
  {
    name: 'Campus Marketplace',
    description: 'Buy and sell textbooks, calculators, and student essentials with fellow MSA students.',
    icon: ShoppingBag,
    status: 'available' as const,
    href: '/marketplace',
  },
  {
    name: 'Lost & Found',
    description: 'Report missing items or check items turned in at campus security desks.',
    icon: Search,
    status: 'available' as const,
    href: '/lost-and-found',
  },
  {
    name: 'Sports & Rec',
    description: 'Follow intramural tournaments, team standings, and live match scores.',
    icon: Trophy,
    status: 'available' as const,
    href: '/sports',
  },
  {
    name: 'Polls & Feedback',
    description: 'Vote in Student Union polls and share suggestions to improve campus life.',
    icon: Vote,
    status: 'available' as const,
    href: '/polls',
  },
  {
    name: 'Campus Community',
    description: 'Join faculty channels, chat with classmates, and read official announcements.',
    icon: MessageSquare,
    status: 'available' as const,
    href: '/community/channels',
  },
];

/**
 * CSR (Client-Side Rendering) — Student Campus Dashboard Home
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
      {/* MSA University Welcome Hero */}
      <section className="msa-hero-surface relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-sm border border-primary/20">
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#d4af37]/20 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
          <div className="space-y-2">
            <p
              data-gsap="hero"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#f2cb63]"
            >
              October University for Modern Sciences &amp; Arts
            </p>
            <h1 data-gsap="hero" className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Your Campus, All in One Place
            </h1>
            <p data-gsap="hero" className="text-sm text-white/80 max-w-2xl">
              Explore student clubs, reserve seats at upcoming campus events, and stay connected
              with everything happening across MSA University.
            </p>
          </div>

          <div data-gsap="hero" className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#d4af37] text-[#0f1f1c] text-xs font-semibold hover:bg-[#e5c14c] transition-colors"
            >
              Browse Events
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/clubs"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-white/25 bg-white/10 text-white text-xs font-medium hover:bg-white/20 transition-colors"
            >
              Explore Clubs
            </Link>
          </div>
        </div>
      </section>

      {/* Clean Student Stats */}
      <section data-gsap="stagger" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Active Student Clubs</span>
            <Users className="w-4 h-4 text-primary" aria-hidden="true" />
          </div>
          <p className="text-2xl font-semibold tabular-nums">{clubs.length}</p>
          <p className="text-xs text-muted-foreground">Open to all faculties</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Upcoming Events</span>
            <Calendar className="w-4 h-4 text-primary" aria-hidden="true" />
          </div>
          <p className="text-2xl font-semibold tabular-nums">{events.length}</p>
          <p className="text-xs text-muted-foreground">Workshops, talks &amp; socials</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Open Event Seats</span>
            <Sparkles className="w-4 h-4 text-secondary" aria-hidden="true" />
          </div>
          <p className="text-2xl font-semibold tabular-nums">{openSeats}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${liveConnected ? 'bg-emerald-500' : 'bg-slate-400'}`}
              aria-hidden="true"
            />
            {liveConnected ? 'Updating live' : `${totalSeatsFilled} students registered`}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Campus Services</span>
            <Compass className="w-4 h-4 text-accent" aria-hidden="true" />
          </div>
          <p className="text-2xl font-semibold tabular-nums">7</p>
          <p className="text-xs text-muted-foreground">Designed for MSA students</p>
        </div>
      </section>

      {lastUpdate && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs flex items-center justify-between">
          <span>
            <strong>Just now:</strong> {lastUpdate.studentName} reserved a spot at{' '}
            <strong>{lastUpdate.eventTitle}</strong> ({lastUpdate.seatsRemaining} seats left)
          </span>
          <span className="text-muted-foreground">
            {new Date(lastUpdate.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
      )}

      {/* Upcoming Events Highlight */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Happening Soon on Campus</h2>
            <p className="text-xs text-muted-foreground">
              Quick look at upcoming student events — reserve your seat before they fill up.
            </p>
          </div>
          <Link
            href="/events"
            className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1"
          >
            See all events
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div data-gsap="stagger" className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {events.slice(0, 3).map((ev) => {
            const remaining = Math.max(0, ev.capacity - ev.rsvpCount);
            return (
              <Link
                key={ev._id}
                href="/events"
                className="rounded-xl border border-border bg-card p-5 space-y-3 hover:border-secondary/60 transition-colors"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
                    {ev.clubName}
                  </span>
                  <span className="text-secondary font-medium tabular-nums">
                    {remaining} seats left
                  </span>
                </div>
                <h3 className="text-sm font-semibold leading-snug">{ev.title}</h3>
                <p className="text-xs text-muted-foreground">
                  {new Date(ev.startTime).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}{' '}
                  · {ev.location}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Campus Services Grid */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Explore Campus Services</h2>
          <p className="text-xs text-muted-foreground">
            Everything you need for daily life at MSA University.
          </p>
        </div>

        <div data-gsap="stagger" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {STUDENT_SERVICES.map((service) => {
            const Icon = service.icon;
            const isAvailable = service.status === 'available';

            return (
              <div
                key={service.name}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 bg-card ${
                  isAvailable ? 'border-secondary/60' : 'border-border'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-primary">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <span
                      className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${
                        isAvailable
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {isAvailable ? 'Available' : 'Coming Soon'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold">{service.name}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {service.description}
                  </p>
                </div>

                {isAvailable && service.href ? (
                  <Link
                    href={service.href}
                    className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1 pt-2 border-t border-border"
                  >
                    Open {service.name}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="text-xs text-muted-foreground pt-2 border-t border-border">
                    Launching soon on MSA Life
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
