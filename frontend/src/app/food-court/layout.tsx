import Link from 'next/link';
import DashboardLink from './dashboard/link';
import { ShoppingBag, Utensils } from 'lucide-react';
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-4 items-center text-sm font-medium">
        <Link className="flex gap-2 items-center mr-auto" href="/food-court">
          <Utensils size={18} />
          Food Court
        </Link>
        <DashboardLink />
        <Link href="/food-court/info">Pickup guide</Link>
        <Link
          href="/food-court/orders"
          className="flex items-center gap-2 bg-secondary text-white dark:text-slate-950 rounded-full px-4 py-2"
        >
          <ShoppingBag size={16} />
          Bag & orders
        </Link>
      </nav>
      {children}
    </div>
  );
}
