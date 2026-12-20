import Link from 'next/link';
export default function SportsLayout({ children }: { children: React.ReactNode }) {
  return <div className="space-y-6">
    <nav aria-label="Sports navigation" className="flex flex-wrap gap-2 border-b border-border pb-4">
      { [['tournaments','Tournaments'],['standings','Standings'],['live','Live Scores'],['rules','Sports Guidelines']].map(([path,label]) =>
        <Link key={path} href={'/sports/' + path} className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-muted">{label}</Link>) }
    </nav>
    {children}
  </div>;
}
