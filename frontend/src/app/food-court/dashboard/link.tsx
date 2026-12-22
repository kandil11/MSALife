'use client';
import Link from 'next/link';
import { Store } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';

export function useManager() {
  const { ready, user, token } = useAuth();
  const allowed = user?.role === 'Admin' || user?.role === 'Vendor/Club Admin';
  return { ready, manager: allowed && token ? { user, token } : null };
}

export default function DashboardLink() {
  const { manager } = useManager();
  return manager ? (
    <Link
      className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-on-primary"
      href="/food-court/dashboard"
    >
      <Store size={16} /> Vendor dashboard
    </Link>
  ) : null;
}
