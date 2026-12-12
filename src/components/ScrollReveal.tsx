import React, { useLayoutEffect, useRef } from 'react';
import { ensureGsapPlugins, gsap, prefersReducedMotion } from '../services/motionSetup';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  immediate?: boolean;
  delay?: number;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  immediate = false,
  delay = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion()) return;

    ensureGsapPlugins();

    const ctx = gsap.context(() => {
      if (immediate) {
        gsap.fromTo(
          node,
          { opacity: 0.94, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.18,
            delay,
            ease: 'power2.out',
            force3D: true,
            clearProps: 'transform,opacity',
          }
        );
      } else {
        gsap.fromTo(
          node,
          { opacity: 0.94, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.2,
            delay,
            ease: 'power2.out',
            force3D: true,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: node,
              start: 'top 95%',
              once: true,
            },
          }
        );
      }
    }, ref);

    return () => ctx.revert();
  }, [delay, immediate]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};
