import { PropsWithChildren, useEffect, useRef, useState } from "react";

type Strategy = "idle" | "intersect";

interface DeferredRenderProps {
  strategy?: Strategy;
  /** Only for `intersect` strategy */
  rootMargin?: string;
  /** Only for `idle` strategy */
  idleTimeoutMs?: number;
  fallback?: React.ReactNode;
}

/**
 * Defers rendering heavy UI to improve Core Web Vitals:
 * - `idle`: render after main thread is idle (or after a timeout fallback)
 * - `intersect`: render when near viewport (IntersectionObserver)
 */
export default function DeferredRender({
  children,
  strategy = "intersect",
  rootMargin = "600px",
  idleTimeoutMs = 1200,
  fallback = null,
}: PropsWithChildren<DeferredRenderProps>) {
  const [enabled, setEnabled] = useState(strategy === "idle" ? false : false);
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (strategy === "idle") {
      const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };

      const enable = () => {
        if (cancelled) return;
        setEnabled(true);
      };

      // Prefer requestIdleCallback, fallback to a short timeout.
      if (typeof w.requestIdleCallback === "function") {
        w.requestIdleCallback(enable, { timeout: idleTimeoutMs });
      } else {
        window.setTimeout(enable, idleTimeoutMs);
      }

      return () => {
        cancelled = true;
      };
    }

    // intersect
    const el = hostRef.current;
    if (!el) {
      setEnabled(true);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setEnabled(true);
          obs.disconnect();
        }
      },
      { rootMargin, threshold: 0 }
    );

    obs.observe(el);

    return () => {
      cancelled = true;
      obs.disconnect();
    };
  }, [strategy, rootMargin, idleTimeoutMs]);

  return <div ref={hostRef}>{enabled ? children : fallback}</div>;
}
