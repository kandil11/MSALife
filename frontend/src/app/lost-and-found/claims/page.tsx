'use client';

/**
 * CSR (Client-Side Rendering) — the claim form, "my claims" list and live claim
 * notifications all depend on the signed-in student, so this page renders in
 * the browser and keeps itself up to date.
 */
import React, { Suspense } from 'react';
import { LostFoundNav } from '@/components/lost-and-found/LostFoundNav';
import { ClaimsCenter } from '@/components/lost-and-found/ClaimsCenter';

export default function ClaimsPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div>
          <p className="text-xs font-medium text-secondary mb-1">Lost &amp; Found</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Claim an Item</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Tell campus security why an item is yours. You will get a notification here the moment your
            claim is approved.
          </p>
        </div>
        <LostFoundNav active="/lost-and-found/claims" />
      </section>

      <Suspense fallback={<div className="h-40 rounded-xl border border-border bg-card animate-pulse" />}>
        <ClaimsCenter />
      </Suspense>
    </div>
  );
}
