export const dynamic = 'force-static';
export default function SportsRules() {
  return <section className="space-y-5">
    <h1 className="text-3xl font-bold">Campus sports guidelines</h1>
    <p className="text-muted-foreground">General participation guidance. Confirm official rules and venue availability with your tournament organizer.</p>
    {[
      ['Participation','Register with your team captain before the tournament registration closes. Confirm the eligible roster and match times with the organizer.'],
      ['Fair play','Respect opponents, officials and teammates. Follow the sport-specific rules explained by the organizer.'],
      ['Safety','Warm up, use appropriate equipment and report injuries or unsafe conditions to the organizer.'],
      ['Results','Authorized scorekeepers publish match results. Contact the organizer if you notice a discrepancy.'],
    ].map(([title,body]) => <article key={title} className="rounded-xl border border-border bg-card p-5"><h2 className="font-semibold text-lg">{title}</h2><p className="mt-2 text-muted-foreground">{body}</p></article>)}
  </section>;
}
