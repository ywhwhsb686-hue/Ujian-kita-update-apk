import React from 'react';
import { useSmoothScrollReveal } from '../hooks/useSmoothScrollReveal';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  immediate?: boolean;
  staggerIndex?: number;
  lowPerf?: boolean;
  active?: boolean;
  delay?: number;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  immediate = false,
  staggerIndex = 0,
  lowPerf = false,
  active = true,
}) => {
  const effectiveIndex = immediate ? 0 : staggerIndex;
  const { ref, visible } = useSmoothScrollReveal<HTMLDivElement>(
    effectiveIndex,
    lowPerf,
    active
  );

  return (
    <div
      ref={ref}
      className={`scroll-reveal-item ${visible ? 'is-revealed' : ''} ${className}`.trim()}
    >
      {children}
    </div>
  );
};
