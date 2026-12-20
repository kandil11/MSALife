'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { MessagesSquare } from 'lucide-react';

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  const current = usePathname();
  return <section className="mx-auto max-w-4xl space-y-4 sm:space-y-6">
    <header className="rounded-2xl overflow-hidden border border-border bg-card">
      <h1 className="flex items-center gap-2 bg-primary px-4 py-4 text-lg font-bold text-on-primary dark:bg-muted dark:text-foreground sm:px-6 sm:text-2xl"><MessagesSquare /> Campus Community</h1>
      <nav aria-label="Community" className="grid grid-cols-2 gap-1 p-2 text-sm font-semibold sm:grid-cols-4">
        {Object.entries({ channels: 'Channels', chat: 'Live chat', announcements: 'Noticeboard', conduct: 'Guidelines' }).map(([path, label]) =>
          <Link key={path} href={'/community/' + path} aria-current={current === '/community/' + path ? 'page' : undefined}
            className="flex min-h-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:text-secondary">{label}</Link>)}
      </nav>
    </header>
    {children}
  </section>;
}
