'use client';

import { useAuth } from '@/components/AuthContext';
import { MarketplaceInbox } from '@/components/marketplace/MarketplaceInbox';
import { cardClass, MarketplaceNav } from '@/components/marketplace/MarketplaceNav';

export default function OffersPage() {
  const { user, token } = useAuth();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">My Offers</h1>
        <p className="mt-2 text-sm text-muted-foreground">Manage the offers you’ve received, the offers you’ve made, and the items you’re selling.</p>
      </div>
      <MarketplaceNav active="/marketplace/offers" />
      {user?.role === 'Student' && token ? <MarketplaceInbox key={token} userId={user.id} token={token} /> :
        <p className={cardClass}>Sign in with a student account to manage your offers and listings.</p>}
    </div>
  );
}
