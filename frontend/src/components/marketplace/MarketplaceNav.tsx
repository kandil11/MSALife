import Link from 'next/link';

const LINKS = [
  ['/marketplace', 'Browse items'],
  ['/marketplace/offers', 'My Offers'],
  ['/marketplace/safety', 'Buying safely'],
];

export function MarketplaceNav({ active }: { active?: string }) {
  return (
    <nav aria-label="Marketplace" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-border pb-3 text-sm">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={active === href ? 'page' : undefined}
          className={active === href ? 'font-semibold text-secondary' : 'text-muted-foreground hover:underline'}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export const cardClass = 'rounded-xl border border-border bg-card p-5 sm:p-6';
export const inputClass = 'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm';
export const buttonClass = 'rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-white hover:opacity-90 dark:bg-blue-700 disabled:opacity-50';
export const secondaryButtonClass = 'rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50';
