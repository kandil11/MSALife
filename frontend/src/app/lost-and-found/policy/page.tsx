import React from 'react';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Clock, FileSearch, MapPin, PackageCheck, ShieldCheck } from 'lucide-react';
import { LostFoundNav } from '@/components/lost-and-found/LostFoundNav';

/**
 * SSG (Static Site Generation) — desk locations, opening hours and claim steps
 * never change between requests, so this page is pre-rendered at build time.
 */
export const dynamic = 'force-static';

const DESKS = [
  {
    name: 'Main Security Desk · Gate 1',
    where: 'Main entrance, next to the turnstiles',
    hours: 'Sun – Thu · 8:00 AM – 8:00 PM\nSat · 9:00 AM – 3:00 PM',
    note: 'Phones, laptops, wallets and ID cards are always kept here in the safe.',
  },
  {
    name: 'Library Help Desk',
    where: 'Library ground floor, beside the self-checkout',
    hours: 'Sun – Thu · 9:00 AM – 9:00 PM',
    note: 'Items left in study rooms and reading areas.',
  },
  {
    name: 'Student Affairs · Building G',
    where: 'Building G, ground floor, room G-014',
    hours: 'Sun – Thu · 9:00 AM – 4:00 PM',
    note: 'Items from the sports hall, courtyards and food court.',
  },
  {
    name: 'Building D Reception',
    where: 'Building D lobby',
    hours: 'Sun – Thu · 8:30 AM – 5:00 PM',
    note: 'Items left in labs and lecture halls in Buildings D and E.',
  },
];

const CLAIM_STEPS = [
  {
    icon: FileSearch,
    title: 'Find your item',
    text: 'Browse the found items list. Pick the item that looks like yours — we keep some details hidden on purpose.',
  },
  {
    icon: ShieldCheck,
    title: 'Prove it is yours',
    text: 'Send a claim describing something only the owner would know: a lock-screen photo, a scratch, what is inside, a serial number.',
  },
  {
    icon: BadgeCheck,
    title: 'Wait for approval',
    text: 'Campus security checks your answer, usually within one working day. You will see an alert on MSA Life as soon as they decide.',
  },
  {
    icon: PackageCheck,
    title: 'Pick it up',
    text: 'Bring your MSA student ID to the desk shown on your claim. You will sign a short form and take your item home.',
  },
];

const RULES = [
  'Unclaimed items are kept for 60 days, then donated or recycled. ID cards are returned to the Registrar after 14 days.',
  'Found something? Hand it to the nearest desk, then log it on MSA Life so the owner can find it faster.',
  'Never hand a found item directly to someone who says it is theirs — let the desk verify it.',
  'False claims are taken seriously and are referred to Student Affairs.',
];

export default function LostAndFoundPolicyPage() {
  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div>
          <p className="text-xs font-medium text-secondary mb-1">Lost &amp; Found</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Desks, Hours &amp; How to Claim</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Everything you need to get a lost item back — where items are kept, when desks are open, and
            what to bring with you.
          </p>
        </div>
        <LostFoundNav active="/lost-and-found/policy" />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">How claiming works</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CLAIM_STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="rounded-xl border border-border bg-card p-5 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary text-on-primary text-xs font-semibold flex items-center justify-center">
                  {i + 1}
                </span>
                <Icon className="w-4 h-4 text-primary dark:text-secondary" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Lost &amp; Found desks</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DESKS.map((desk) => (
            <div key={desk.name} className="rounded-xl border border-border bg-card p-5 space-y-2.5">
              <h3 className="text-sm font-semibold">{desk.name}</h3>
              <p className="text-xs text-muted-foreground flex gap-2">
                <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                {desk.where}
              </p>
              <p className="text-xs text-muted-foreground flex gap-2 whitespace-pre-line">
                <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                {desk.hours}
              </p>
              <p className="text-xs leading-relaxed pt-2 border-t border-border">{desk.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-6 space-y-3">
        <h2 className="text-base font-semibold">Good to know</h2>
        <ul className="space-y-2">
          {RULES.map((rule) => (
            <li key={rule} className="flex gap-2 text-sm text-muted-foreground">
              <BadgeCheck className="w-4 h-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-muted/50 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-semibold">Lost something?</p>
          <p className="text-xs text-muted-foreground">
            Check what has been handed in, or post a missing item notice so finders know to look out for it.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/lost-and-found"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95"
          >
            Browse found items
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/lost-and-found/reports"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-card text-xs font-medium hover:bg-muted"
          >
            Report a missing item
          </Link>
        </div>
      </section>
    </div>
  );
}
