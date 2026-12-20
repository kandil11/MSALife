'use client';

import State from './State';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <State title="This page couldn't open" detail="Try loading it again in a moment." retry={reset} />;
}
