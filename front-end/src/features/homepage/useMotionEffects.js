import { useEffect, useState } from "react";

/**
 * Tracks page scroll progress (0..1), whether scroll passed threshold,
 * and initializes IntersectionObserver scroll-reveal animations safely.
 */
export function useScrollEffects(containerRef) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [motionReady, setMotionReady] = useState(false);

  useEffect(() => {
    function handleScroll() {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
      const ratio = Math.min(Math.max(scrollTop / maxScroll, 0), 1);

      setScrollProgress(ratio);
      setShowBackToTop(scrollTop > 420);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const targets = Array.from(root.querySelectorAll(".mx-reveal"));

    if (reducedMotion || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-revealed"));
      return undefined;
    }

    setMotionReady(true);

    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const siblings = Array.from(
            el.parentElement?.querySelectorAll(":scope > .mx-reveal") || [],
          );
          const index = Math.max(siblings.indexOf(el), 0);
          el.style.setProperty("--reveal-delay", `${Math.min(index * 70, 280)}ms`);
          el.classList.add("is-revealed");
          currentObserver.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [containerRef]);

  return { scrollProgress, showBackToTop, motionReady };
}

/**
 * Updates cursor spotlight coordinates (--spot-x / --spot-y) on interactive surfaces.
 */
export function handleSpotlightMove(event) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  el.style.setProperty("--spot-x", `${x}px`);
  el.style.setProperty("--spot-y", `${y}px`);
  el.classList.add("is-hovered");
}

export function handleSpotlightLeave(event) {
  event.currentTarget.classList.remove("is-hovered");
}
