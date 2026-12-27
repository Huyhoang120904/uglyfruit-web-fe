"use client";
import { useMotionPreference } from "./use-motion-preference";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { motion, useScroll } from "motion/react";

function clearFragment() {
  if (location.hash) {
    history.replaceState(history.state, "", location.pathname + location.search);
  }
}

function navigate(event: MouseEvent<HTMLDivElement>) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  const section = link && document.getElementById(link.hash.slice(1));
  if (!section) return;
  event.preventDefault();
  clearFragment();
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
  section.scrollIntoView({ block: "start" });
}

export function LandingFrame({ children, className }: { children: ReactNode; className: string }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useMotionPreference();
  const { scrollYProgress } = useScroll();
  useEffect(() => {
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    const section = document.getElementById(location.hash.slice(1));
    if (section) clearFragment();
    if (entry?.type === "reload" && new URL(entry.name).pathname === location.pathname) {
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (section) {
      section.scrollIntoView({ behavior: "instant" });
    }
  }, []);

  useEffect(() => {
    if (reduced || !root.current || !("IntersectionObserver" in window)) return;
    const blocks = root.current.querySelectorAll(
      "main :is(h1, h2, .lead, .eyebrow, .partner-row, .journey-text article, dt, dd, .trace-list h3, .trace-list p, details, .freight-action, .crate-photo, .cost-photo)"
    );
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-reading");
        } else if (entry.boundingClientRect.top > window.innerHeight) {
          entry.target.classList.remove("is-reading");
        }
      }
    }, { rootMargin: "0px 0px -4% 0px" });
    blocks.forEach(block => observer.observe(block));
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <div ref={root} className={`mango-page ${className}`} onClick={navigate}>
      {!reduced && <motion.div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-[#d9ab5d]" style={{ scaleX: scrollYProgress }} />}
      {children}
    </div>
  );
}
