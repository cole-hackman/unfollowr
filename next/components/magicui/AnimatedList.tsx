"use client";
// Adapted from Magic UI "animated-list" (MIT, see LICENSE.md). Items are in
// the HTML from the start and keep their space, so nothing shifts; they pop in
// one by one, once, when the list scrolls into view.
import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";

type Props = {
  children: ReactNode;
  className?: string;
  /** Milliseconds between items. */
  delay?: number;
};

export function AnimatedList({ children, className, delay = 350 }: Props) {
  const ref = useRef<HTMLUListElement>(null);
  const [state, setState] = useState<"shown" | "waiting" | "playing">("shown");

  useEffect(() => {
    const list = ref.current;
    if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen: leave it alone instead of hiding what is being read.
    if (list.getBoundingClientRect().top < window.innerHeight) return;
    setState("waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState("playing");
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <ul ref={ref} className={clsx("flex flex-col gap-2.5", className)}>
      {Children.map(children, (child, i) => (
        <li
          className={clsx(state === "waiting" && "opacity-0", state === "playing" && "magic-list-item")}
          style={state === "playing" ? { animationDelay: `${i * delay}ms` } : undefined}
        >
          {child}
        </li>
      ))}
    </ul>
  );
}
