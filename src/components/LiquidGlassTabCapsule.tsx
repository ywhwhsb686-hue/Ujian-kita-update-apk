import React, { useEffect, useRef, useState } from 'react';

export interface GlassTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface LiquidGlassTabCapsuleProps {
  items: GlassTabItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export const LiquidGlassTabCapsule: React.FC<LiquidGlassTabCapsuleProps> = ({
  items,
  activeId,
  onSelect,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  useEffect(() => {
    const syncIndicator = () => {
      const container = containerRef.current;
      const activeEl = itemRefs.current[activeId];
      if (!container || !activeEl) return;
      const cRect = container.getBoundingClientRect();
      const aRect = activeEl.getBoundingClientRect();
      setIndicator({
        left: Math.max(0, aRect.left - cRect.left),
        width: Math.max(0, aRect.width),
      });
    };

    syncIndicator();
    const rafId = window.requestAnimationFrame(syncIndicator);
    window.addEventListener('resize', syncIndicator);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncIndicator);
    };
  }, [activeId, items.length]);

  return (
    <nav
      ref={containerRef}
      aria-label="Navigasi Utama"
      className="lg-glass-pill relative flex items-center rounded-full p-1"
    >
      <span
        aria-hidden="true"
        className="lg-active-indicator pointer-events-none absolute top-1 bottom-1 left-0 rounded-full"
        style={{
          transform: `translate3d(${indicator.left}px, 0, 0)`,
          width: `${indicator.width}px`,
        }}
      />
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              itemRefs.current[item.id] = el;
            }}
            type="button"
            onClick={() => onSelect(item.id)}
            className="relative z-10 flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-transform duration-150 active:scale-[0.96] cursor-pointer whitespace-nowrap"
            aria-current={isActive ? 'page' : undefined}
          >
            <span className={`shrink-0 ${isActive ? 'opacity-100' : 'opacity-80'}`}>
              {item.icon}
            </span>
            <span className={isActive ? 'opacity-100 font-semibold' : 'opacity-80'}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
