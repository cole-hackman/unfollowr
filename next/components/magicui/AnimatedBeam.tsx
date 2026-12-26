"use client";
// Adapted from Magic UI "animated-beam" (MIT, see LICENSE.md). The moving
// gradient is a CSS dash animation here, so it needs no motion library, and
// it stops after a few passes instead of looping for ever.
import { useEffect, useState, type RefObject } from "react";

type Props = {
  containerRef: RefObject<HTMLElement>;
  fromRef: RefObject<HTMLElement>;
  toRef: RefObject<HTMLElement>;
  /** How far the line bows, in pixels. Positive bows up. */
  curvature?: number;
  /** Seconds before the first pass. */
  delay?: number;
};

export function AnimatedBeam({ containerRef, fromRef, toRef, curvature = 0, delay = 0 }: Props) {
  const [path, setPath] = useState("");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const update = () => {
      if (!fromRef.current || !toRef.current) return;
      const box = container.getBoundingClientRect();
      const a = fromRef.current.getBoundingClientRect();
      const b = toRef.current.getBoundingClientRect();
      const x1 = a.right - box.left;
      const y1 = a.top - box.top + a.height / 2;
      const x2 = b.left - box.left;
      const y2 = b.top - box.top + b.height / 2;
      setPath(`M ${x1},${y1} Q ${(x1 + x2) / 2},${(y1 + y2) / 2 - curvature} ${x2},${y2}`);
    };
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, fromRef, toRef, curvature]);

  return (
    <svg aria-hidden="true" fill="none" className="pointer-events-none absolute inset-0 h-full w-full">
      <path d={path} stroke="var(--border-strong)" strokeWidth={2} strokeLinecap="round" />
      {path && (
        <path
          d={path}
          pathLength={100}
          stroke="var(--primary)"
          strokeWidth={2}
          strokeLinecap="round"
          className="magic-beam"
          style={{ animationDelay: `${delay}s` }}
        />
      )}
    </svg>
  );
}
