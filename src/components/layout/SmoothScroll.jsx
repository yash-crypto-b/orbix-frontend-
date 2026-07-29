import { useEffect } from 'react';
import Lenis from 'lenis';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export default function SmoothScroll({ children }) {
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);

    let lenis = null;
    let rafId = 0;

    const stopLenis = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }

      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
    };

    const startLenis = () => {
      root.style.scrollBehavior = 'auto';

      if (mediaQuery.matches || lenis) {
        return;
      }

      lenis = new Lenis({
        autoRaf: false,
        anchors: {
          offset: 112,
          duration: 0.7,
        },
        duration: 0.7,
        easing: (t) => 1 - Math.pow(1 - t, 3),
        gestureOrientation: 'vertical',
        lerp: 0.12,
        smoothWheel: true,
        syncTouch: true,
        syncTouchLerp: 0.08,
        touchMultiplier: 1,
        wheelMultiplier: 0.9,
        overscroll: true,
        allowNestedScroll: true,
      });

      const raf = (time) => {
        lenis?.raf(time);
        rafId = window.requestAnimationFrame(raf);
      };

      rafId = window.requestAnimationFrame(raf);
    };

    const handleMotionChange = () => {
      stopLenis();
      if (!mediaQuery.matches) {
        startLenis();
      }
    };

    startLenis();

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleMotionChange);
    } else {
      mediaQuery.addListener(handleMotionChange);
    }

    return () => {
      stopLenis();

      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', handleMotionChange);
      } else {
        mediaQuery.removeListener(handleMotionChange);
      }

      root.style.scrollBehavior = '';
    };
  }, []);

  return children;
}
