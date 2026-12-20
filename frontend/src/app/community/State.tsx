'use client';

import { useContext } from 'react';
import Link from 'next/link';
import { LoaderCircle, LogIn, MessagesSquare, RefreshCw } from 'lucide-react';
import { OpenSignIn } from '@/components/DashboardShell';

type Props = {
  title: string;
  detail?: string;
  loading?: boolean;
  signIn?: boolean;
  retry?: () => void;
};

export default function State({ title, detail, loading, signIn, retry }: Props) {
  const open = useContext(OpenSignIn);
  const Icon = loading ? LoaderCircle : signIn ? LogIn : retry ? RefreshCw : MessagesSquare;
  return <div className="rounded-xl border border-border bg-card px-4 py-8 text-center sm:py-12">
    <div role="status">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-secondary">
        <Icon aria-hidden className={loading ? 'motion-safe:animate-spin' : ''} />
      </span>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      {detail && <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted-foreground">{detail}</p>}
    </div>
    {!loading && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
      {(signIn || retry) && <button onClick={signIn ? open : retry}
        className="min-h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary hover:opacity-90 dark:bg-secondary dark:text-background">
        {signIn ? 'Sign in' : 'Try again'}
      </button>}
      <Link className="rounded-lg px-3 py-3 text-sm font-semibold text-secondary hover:underline" href="/community/conduct">Read guidelines</Link>
    </div>}
  </div>;
}
