import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, Clock, Users, ArrowRight } from 'lucide-react';
import { fetchClubs } from '@/lib/api';

/**
 * ISR (Incremental Static Regeneration) — revalidates every 60 seconds
 */
export const revalidate = 60;

export default async function ClubsDirectoryPage() {
  const { clubs } = await fetchClubs({ next: { revalidate: 60 } });

  return (
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-secondary mb-1">MSA Student Societies</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Student Clubs</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Meet students who share your interests, build projects together, and join weekly
            sessions across campus.
          </p>
        </div>

        <Link
          href="/guide"
          className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1"
        >
          How to join or start a club
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {clubs.map((club) => (
          <article
            key={club._id}
            className="rounded-xl border border-border bg-card p-6 flex flex-col justify-between gap-4 hover:border-secondary/60 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary">
                  {club.category}
                </span>
                <span className="text-xs text-muted-foreground inline-flex items-center gap-1 tabular-nums">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  {club.memberCount} members
                </span>
              </div>

              <div>
                <h2 className="text-lg font-semibold">{club.name}</h2>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  {club.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground pt-2">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                  {club.meetingLocation}
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                  {club.meetingSchedule}
                </p>
                <p className="flex items-center gap-1.5 sm:col-span-2">
                  <Mail className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                  Club Lead: <strong className="text-foreground">{club.presidentName}</strong> (
                  {club.contactEmail})
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-border flex items-center justify-between">
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {club.isActive ? 'Open for New Members' : 'Applications Closed'}
              </span>
              <Link
                href="/events"
                className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1"
              >
                Upcoming Events
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
