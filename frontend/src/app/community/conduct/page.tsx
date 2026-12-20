export const dynamic = 'force-static';

export default function Conduct() {
  return <>
    <h2 className="text-xl font-bold">Community guidelines</h2>
    <div className="divide-y divide-border rounded-xl border border-border bg-card px-5">
      {[
        ['Respect classmates', 'Disagree with ideas kindly. Leave out insults, harassment and discriminatory language.'],
        ['Protect privacy', 'Public channels are shared across MSA. Keep student IDs, phone numbers and private screenshots out of chat.'],
        ['Stay on topic', 'Choose the channel that fits your question. Avoid repeated posts, ads and exam answers.'],
        ['Check before sharing', 'Check dates and sources on the noticeboard. Tell a campus administrator about abuse or impersonation.'],
      ].map(([title, body]) => <article key={title} className="space-y-1 py-5">
        <h3 className="font-bold">{title}</h3><p className="text-muted-foreground">{body}</p>
      </article>)}
    </div>
  </>;
}
