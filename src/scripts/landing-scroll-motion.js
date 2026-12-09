/**
 * Scroll motion choreography for the Asilo Builders landing page.
 * - Activates progressive-enhancement pre-reveal state (`html.has-scroll-motion`)
 *   only when JS runs and `prefers-reduced-motion` is not reduced.
 * - Reveals `[data-scroll-group]` sections once on entry (and immediately for
 *   any group already above or inside the viewport on load/reload).
 * - Animates `.landing-stats dd` numerals with a crisp cubic ease-out count-up
 *   synced to each stat's reveal delay, without mutating SSR markup.
 */

function animateCount(el, delayMs) {
  const raw = (el.textContent ?? "").trim();
  const match = /^([+]?)(\d+)$/.exec(raw);
  if (!match) return;

  const prefix = match[1];
  const target = Number(match[2]);
  if (!Number.isFinite(target) || target <= 0) return;

  const duration = 640;
  let rafId = 0;
  let timerId = 0;

  const step = (startTime) => (now) => {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - (1 - t) ** 3;
    const value = Math.max(1, Math.round(eased * target));
    el.textContent = `${prefix}${value}`;
    if (t < 1) {
      rafId = requestAnimationFrame(step(startTime));
    } else {
      el.textContent = raw;
    }
  };

  el.textContent = `${prefix}0`;
  timerId = window.setTimeout(() => {
    rafId = requestAnimationFrame((now) => step(now)(now));
  }, delayMs);

  return () => {
    window.clearTimeout(timerId);
    cancelAnimationFrame(rafId);
    el.textContent = raw;
  };
}

export function initLandingScrollMotion() {
  const groups = Array.from(document.querySelectorAll("[data-scroll-group]"));
  if (!groups.length) return () => {};

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cleanups = [];

  const revealAll = () => {
    document.documentElement.classList.remove("has-scroll-motion");
    cleanups.forEach((fn) => fn());
    cleanups.length = 0;
    groups.forEach((group) => {
      group.setAttribute("data-revealed", "");
    });
  };

  if (reduced.matches || !("IntersectionObserver" in window)) {
    revealAll();
    return () => {};
  }

  document.documentElement.classList.add("has-scroll-motion");

  const triggerGroup = (group) => {
    if (group.hasAttribute("data-revealed")) return;
    group.setAttribute("data-revealed", "");

    if (group.classList.contains("landing-stats")) {
      const delays = [0, 75, 135];
      group.querySelectorAll("dd").forEach((dd, idx) => {
        const stop = animateCount(dd, delays[idx] ?? 135);
        if (stop) cleanups.push(stop);
      });
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        triggerGroup(entry.target);
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.14, rootMargin: "0px 0px -6% 0px" }
  );

  const viewportH = window.innerHeight || 800;
  for (const group of groups) {
    const rect = group.getBoundingClientRect();
    // If the user reloaded mid-page, reveal anything already passed or visible immediately.
    if (rect.top < viewportH * 0.92) {
      triggerGroup(group);
    } else {
      observer.observe(group);
    }
  }

  const onReducedChange = (event) => {
    if (event.matches) {
      observer.disconnect();
      revealAll();
    }
  };
  reduced.addEventListener?.("change", onReducedChange);

  return () => {
    observer.disconnect();
    reduced.removeEventListener?.("change", onReducedChange);
    cleanups.forEach((fn) => fn());
    cleanups.length = 0;
  };
}
