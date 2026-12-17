import React from 'react';
import { useOneByOneReveal } from '../hooks/useOneByOneReveal';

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
  const { ref, isShown } = useOneByOneReveal<HTMLDivElement>(
    effectiveIndex,
    active,
    lowPerf
  );

  return (
    <div
      ref={ref}
      className={`anim-one-by-one ${isShown ? 'is-shown' : ''} ${className}`.trim()}
    >
      <div className="scroll-fade-item">{children}</div>
    </div>
  );
};
