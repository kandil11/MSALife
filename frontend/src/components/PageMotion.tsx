'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Global GSAP motion wrapper for MSA Life pages.
 * - Smoothly reveals page content on route transitions
 * - Staggers `[data-gsap="stagger"]` children and `[data-gsap="hero"]` elements
 * - Respects `prefers-reduced-motion: reduce` automatically
 */
export function PageMotion({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // Gentle page entrance
        gsap.fromTo(
          el,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'transform' },
        );

        // Hero elements stagger
        const heroItems = el.querySelectorAll('[data-gsap="hero"]');
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            opacity: 0,
            y: 16,
            duration: 0.5,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'transform',
          });
        }

        // Card grid stagger on scroll/load (capped for crispness)
        const staggerGroups = el.querySelectorAll('[data-gsap="stagger"]');
        staggerGroups.forEach((group) => {
          const items = Array.from(group.children).slice(0, 12);
          if (items.length === 0) return;
          gsap.from(items, {
            opacity: 0,
            y: 18,
            duration: 0.45,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: group,
              start: 'top 90%',
              once: true,
            },
          });
        });
      }, el);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [pathname]);

  return (
    <div ref={containerRef} key={pathname}>
      {children}
    </div>
  );
}
