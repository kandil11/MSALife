'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * GSAP Choreography wrapper for MSA Life.
 * - Crisp page-entrance transition on every route change
 * - Staggered hero typography & button reveal (`[data-gsap="hero"]`)
 * - Scroll-triggered Bento card reveals (`[data-gsap="stagger"]` / `[data-gsap="bento"]`)
 * - Animated numeric counters (`[data-gsap-count]`)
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
        gsap.fromTo(
          el,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out', clearProps: 'transform' },
        );

        const heroItems = el.querySelectorAll('[data-gsap="hero"]');
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            opacity: 0,
            y: 18,
            duration: 0.55,
            stagger: 0.075,
            ease: 'power3.out',
            clearProps: 'transform',
          });
        }

        const bentoGroups = el.querySelectorAll('[data-gsap="stagger"], [data-gsap="bento"]');
        bentoGroups.forEach((group) => {
          const items = Array.from(group.children).slice(0, 12);
          if (items.length === 0) return;
          gsap.from(items, {
            opacity: 0,
            y: 20,
            scale: 0.985,
            duration: 0.5,
            stagger: 0.055,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: group,
              start: 'top 92%',
              once: true,
            },
          });
        });

        const ambientOrbs = el.querySelectorAll('[data-gsap="float"]');
        ambientOrbs.forEach((orb) => {
          gsap.to(orb, {
            y: -10,
            x: 8,
            duration: 4.2,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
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
