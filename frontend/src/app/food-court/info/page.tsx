export const dynamic = 'force-static';
export default function Info() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Picking up your food</h1>
      {[
        [
          'Opening hours',
          'Hours vary by outlet. Check the hours on its card and look for “Open now” before ordering.',
        ],
        [
          'Order between classes',
          'Choose items from one outlet, review your bag and place your order. No online payment is taken.',
        ],
        [
          'At the counter',
          'When your order says “Ready for pickup”, head to the outlet and show your order number.',
        ],
        [
          'Dietary needs and allergies',
          'Ask the outlet about ingredients, substitutions and shared cooking surfaces before placing your order.',
        ],
      ].map(([title, text]) => (
        <section
          key={title}
          className="rounded-2xl bg-card border border-border p-5"
        >
          <h2 className="font-semibold">{title}</h2>
          <p className="text-muted-foreground mt-2">{text}</p>
        </section>
      ))}
    </>
  );
}
