import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let isPluginRegistered = false;

export function ensureGsapPlugins(): void {
  if (typeof window === 'undefined' || isPluginRegistered) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({
    ignoreMobileResize: true,
  });
  isPluginRegistered = true;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export { gsap, ScrollTrigger };
