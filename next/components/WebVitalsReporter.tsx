"use client";

import { useReportWebVitals } from "next/web-vitals";
import { useEffect } from "react";

import { isAdminPath, trackEvent } from "@/lib/analytics";

// Core Web Vitals for the page the visitor landed on, sent once as a single
// `web_vitals` event when the tab is hidden (INP and CLS are only final then).
const TRACKED = new Set(["LCP", "INP", "CLS", "FCP", "TTFB"]);
const collected: Record<string, number> = {};
let landingPath = "";
let sent = false;

function flush() {
  if (sent || !landingPath || isAdminPath(landingPath)) return;
  if (!Object.keys(collected).length) return;
  sent = true;
  trackEvent("web_vitals", { path: landingPath, ...collected });
}

export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    if (!TRACKED.has(metric.name)) return;
    collected[metric.name.toLowerCase()] = Math.round(metric.value * (metric.name === "CLS" ? 1000 : 1)) / (metric.name === "CLS" ? 1000 : 1);
  });

  useEffect(() => {
    if (!landingPath) landingPath = window.location.pathname.replace(/\/$/, "") || "/";
    const onHidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  return null;
}
