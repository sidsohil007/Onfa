import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { shouldShowScrollToTop } from '../utils/portfolioUtils';

interface ScrollToTopButtonProps {
  hidden?: boolean;
  targetId?: string;
}

export function ScrollToTopButton({
  hidden = false,
  targetId = 'home',
}: ScrollToTopButtonProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const evaluateVisibility = () => {
      rafId = 0;
      const heroEl = document.getElementById(targetId);
      const heroBottom = heroEl ? heroEl.getBoundingClientRect().bottom : null;
      const nextVisible = shouldShowScrollToTop(heroBottom, window.scrollY);
      setIsVisible((prev) => (prev === nextVisible ? prev : nextVisible));
    };

    const handleScrollOrResize = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(evaluateVisibility);
    };

    evaluateVisibility();
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [targetId]);

  const handleScrollToTop = () => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const active = isVisible && !hidden;

  return (
    <button
      type="button"
      onClick={handleScrollToTop}
      aria-label="Scroll to top"
      title="Scroll to top"
      aria-hidden={!active}
      tabIndex={active ? 0 : -1}
      data-testid="scroll-to-top-button"
      className={`fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-30 inline-flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-maroon-dark/92 text-gold-light border border-gold/55 backdrop-blur-md shadow-[0_8px_24px_rgba(74,7,24,0.22)] hover:bg-maroon hover:text-cream hover:border-gold active:scale-95 transition-[opacity,transform,background-color,border-color,color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
        active
          ? 'opacity-100 translate-y-0 pointer-events-auto cursor-pointer'
          : 'opacity-0 translate-y-3 pointer-events-none'
      }`}
    >
      <ArrowUp className="w-4 h-4 sm:w-[18px] sm:h-[18px]" strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
