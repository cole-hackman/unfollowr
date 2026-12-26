"use client";
import { useRef } from "react";
import { FileText, Laptop, UserMinus } from "lucide-react";
import { AnimatedBeam } from "@/components/magicui/AnimatedBeam";

const node =
  "relative z-[1] flex items-center gap-2 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] text-[13px] font-medium leading-4 text-[color:var(--text)]";

/** The product in one picture: two files go into your browser, one list comes out. */
export function ExportFlow() {
  const container = useRef<HTMLDivElement>(null);
  const followers = useRef<HTMLDivElement>(null);
  const following = useRef<HTMLDivElement>(null);
  const browser = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={container}
      role="img"
      aria-label="Two files from your Instagram export, followers and following, open in your browser. A list of who doesn't follow you back comes out."
      className="relative mx-auto mt-12 flex max-w-[560px] items-center justify-between text-left"
    >
      <AnimatedBeam containerRef={container} fromRef={followers} toRef={browser} curvature={12} />
      <AnimatedBeam containerRef={container} fromRef={following} toRef={browser} curvature={-12} delay={0.15} />
      <AnimatedBeam containerRef={container} fromRef={browser} toRef={result} delay={0.7} />

      <div className="flex flex-col gap-3">
        <div ref={followers} className={`${node} px-2.5 py-2.5 sm:px-3`}>
          <FileText size={16} className="hidden shrink-0 sm:block text-[color:var(--primary)]" aria-hidden />
          Followers
        </div>
        <div ref={following} className={`${node} px-2.5 py-2.5 sm:px-3`}>
          <FileText size={16} className="hidden shrink-0 sm:block text-[color:var(--primary)]" aria-hidden />
          Following
        </div>
      </div>
      <div ref={browser} className={`${node} max-w-[80px] flex-col px-2 py-3 text-center sm:max-w-none sm:px-5`}>
        <Laptop size={22} className="shrink-0 text-[color:var(--primary)]" aria-hidden />
        Your browser
      </div>
      <div ref={result} className={`${node} max-w-[92px] flex-col px-2 py-3 text-center sm:max-w-[150px] sm:px-4`}>
        <UserMinus size={22} className="shrink-0 text-[color:var(--primary)]" aria-hidden />
        Doesn&apos;t follow you back
      </div>
    </div>
  );
}
