import { CircleCheck, MapPin, ShieldCheck } from 'lucide-react';
import { cardClass, MarketplaceNav } from '@/components/marketplace/MarketplaceNav';

export const dynamic = 'force-static';

export default function MarketplaceSafetyPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Buying and selling safely</h1>
        <p className="mt-2 text-sm text-muted-foreground">Agree on the details before you meet and take a moment to check the item in person.</p>
      </div>
      <MarketplaceNav active="/marketplace/safety" />
      <div className="grid gap-4 md:grid-cols-2">
        <section className={`${cardClass} space-y-3`}>
          <ShieldCheck className="text-secondary" aria-hidden="true" />
          <h2 className="text-xl font-semibold">Before you pay</h2>
          <ul className="space-y-3 text-sm text-muted-foreground">
            {[
              'Agree on the price in EGP and ask about missing parts or marks.',
              'Check textbook editions and test electronics before handing over money.',
              'Keep your student ID, payment codes, and banking details private.',
            ].map((tip) => (
              <li className="flex gap-2" key={tip}><CircleCheck size={16} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />{tip}</li>
            ))}
          </ul>
        </section>
        <section className={`${cardClass} space-y-3`}>
          <MapPin className="text-secondary" aria-hidden="true" />
          <h2 className="text-xl font-semibold">Where to meet</h2>
          <p className="text-sm text-muted-foreground">Pick a busy campus spot during opening hours, such as the library entrance, the cafeteria seating area, or a staffed entrance. Let a friend know when and where you’re meeting.</p>
        </section>
      </div>
    </div>
  );
}
