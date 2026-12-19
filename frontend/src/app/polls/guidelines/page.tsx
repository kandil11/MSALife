import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  Lightbulb,
  Lock,
  MessageSquareText,
  ShieldCheck,
  Vote,
} from 'lucide-react';

/**
 * SSG (Static Site Generation) — Student Union guidelines, pre-rendered at build time.
 */
export const dynamic = 'force-static';

const VOTING_RULES = [
  {
    icon: Vote,
    title: 'One student, one vote',
    text: 'Every MSA student can vote once in each poll. Pick carefully — your vote is final once submitted.',
  },
  {
    icon: Lock,
    title: 'Your vote is private',
    text: 'Organisers only see the total for each option. Nobody can see which option you chose.',
  },
  {
    icon: CheckCircle2,
    title: 'Polls have a deadline',
    text: 'Each poll shows when it closes. After that, results are kept so everyone can see the outcome.',
  },
  {
    icon: ShieldCheck,
    title: 'Who can start a poll',
    text: 'Polls are created by the Student Union, campus staff and registered club organisers.',
  },
];

const SUGGESTION_TIPS = [
  'Be specific — say what the problem is, where it happens, and what would fix it.',
  'Choose the right department so your idea reaches the team that can act on it.',
  'Search first — if someone already shared your idea, upvote it instead of posting again.',
  'Keep it respectful. Ideas that target individuals or contain offensive language are removed.',
  'You can post anonymously. Your name will be hidden from other students.',
];

const STATUS_STEPS = [
  { label: 'Submitted', text: 'Your idea is live on the Suggestion Box and other students can upvote it.' },
  { label: 'Under review', text: 'The Student Union has passed it to the right department to look into.' },
  { label: 'Implemented', text: 'It happened! You will see a note from the team explaining what changed.' },
];

export default function PollGuidelinesPage() {
  return (
    <div className="space-y-8">
      <section>
        <p className="text-xs font-medium text-secondary mb-1">Student Union</p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          Voting &amp; Feedback Guidelines
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
          Your voice shapes campus life at MSA. Here is how campus polls and the Suggestion Box
          work, and how to make sure your ideas are heard.
        </p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {VOTING_RULES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-xl border border-border bg-card p-5 space-y-2">
            <Icon className="w-5 h-5 text-primary dark:text-secondary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">{title}</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">{text}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-accent" aria-hidden="true" />
            <h2 className="text-base font-semibold">Writing a great suggestion</h2>
          </div>
          <ul className="space-y-2.5">
            {SUGGESTION_TIPS.map((tip) => (
              <li key={tip} className="flex gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquareText className="w-5 h-5 text-primary dark:text-secondary" aria-hidden="true" />
            <h2 className="text-base font-semibold">What happens after you post</h2>
          </div>
          <ol className="space-y-4">
            {STATUS_STEPS.map((step, i) => (
              <li key={step.label} className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-primary text-on-primary text-xs font-semibold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-medium">{step.label}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-muted/50 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex gap-3">
          <HeartHandshake className="w-6 h-6 text-primary dark:text-secondary shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">Questions or concerns?</p>
            <p className="text-xs text-muted-foreground">
              Visit the Student Union office in Building G, Ground Floor (Sun – Thu, 9:00 AM – 4:00 PM).
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href="/polls"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95"
          >
            Browse polls <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/polls/suggestions"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted"
          >
            Share an idea
          </Link>
        </div>
      </section>
    </div>
  );
}
