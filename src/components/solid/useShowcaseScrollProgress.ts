import { createSignal, onMount, onCleanup } from "solid-js";

const START_VIEWPORT_RATIO = 0.7;
const END_VIEWPORT_RATIO = 0.15;

export function useShowcaseScrollProgress(section: () => HTMLElement | undefined) {
  const [progress, setProgress] = createSignal(0);
  let reducedMotion = false;

  const update = () => {
    const element = section();
    if (!element) return;
    if (reducedMotion) {
      setProgress(1);
      return;
    }
    const rect = element.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const startY = viewportHeight * START_VIEWPORT_RATIO;
    const endY = viewportHeight * END_VIEWPORT_RATIO;
    const value = (startY - rect.top) / Math.max(1, startY - endY);
    setProgress(Math.min(1, Math.max(0, value)));
  };

  onMount(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      reducedMotion = motionQuery.matches;
      update();
    };
    syncMotion();

    let rafId: number | null = null;
    const onScroll = () => {
      if (reducedMotion || rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        update();
        rafId = null;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    motionQuery.addEventListener("change", syncMotion);

    onCleanup(() => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      motionQuery.removeEventListener("change", syncMotion);
      if (rafId !== null) cancelAnimationFrame(rafId);
    });
  });

  return progress;
}
