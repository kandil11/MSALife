import React from 'react';
import { BookOpen, CalendarCheck, CheckCircle2, HelpCircle, MapPin, Users } from 'lucide-react';

/**
 * SSG (Static Site Generation) — pre-rendered at build time
 */
export const dynamic = 'force-static';

const CAMPUS_LOCATIONS = [
  { name: 'Student Union & Activities Office', location: 'Building G · Ground Floor', hours: 'Sun – Thu, 9:00 AM – 4:00 PM' },
  { name: 'Main Auditorium', location: 'Building A · Entrance Hall', hours: 'Open during scheduled events' },
  { name: 'Innovation & Entrepreneurship Lounge', location: 'Building G · 2nd Floor', hours: 'Sun – Thu, 10:00 AM – 6:00 PM' },
  { name: 'Robotics & AI Lab', location: 'Building D · Room 204', hours: 'Sun – Thu, 9:00 AM – 5:00 PM' },
];

export default function CampusGuidePage() {
  return (
    <div className="space-y-8">
      <section>
        <p className="text-xs font-medium text-secondary mb-1">Student Handbook</p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          MSA Student Life &amp; Clubs Guide
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
          Everything you need to know about joining student societies, reserving seats at campus
          events, and starting your own club at MSA University.
        </p>
      </section>

      {/* Quick Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 space-y-2">
          <Users className="w-5 h-5 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Joining a Club</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Any enrolled MSA student can join one or more clubs across faculties. Browse the Clubs
            page, check weekly meeting times, and attend an introductory session.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-2">
          <CalendarCheck className="w-5 h-5 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Reserving Event Seats</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Sign in with your MSA student email to reserve a spot for workshops and talks. Seat
            availability updates live so you always know how many spots remain.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-2">
          <HelpCircle className="w-5 h-5 text-secondary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Starting a New Club</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Gather at least 10 interested students and a faculty advisor, then submit a short
            proposal at the Student Union office in Building G.
          </p>
        </div>
      </section>

      {/* Campus Locations Table */}
      <section className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Key Student Activity Locations</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/60 text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-medium">Space</th>
                <th className="px-5 py-3 font-medium">Location</th>
                <th className="px-5 py-3 font-medium">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {CAMPUS_LOCATIONS.map((place) => (
                <tr key={place.name}>
                  <td className="px-5 py-3 font-medium">{place.name}</td>
                  <td className="px-5 py-3 text-muted-foreground">{place.location}</td>
                  <td className="px-5 py-3 text-muted-foreground">{place.hours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Event Etiquette */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Campus Event Guidelines</h2>
        </div>
        <ul className="space-y-2 text-xs text-muted-foreground">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            Please cancel your reservation if you can no longer attend so another student can take
            the seat.
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            Bring your MSA Student ID for check-in at workshops and auditorium sessions.
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            Club organizers must publish events at least 48 hours in advance so students can plan
            around classes.
          </li>
        </ul>
      </section>
    </div>
  );
}
