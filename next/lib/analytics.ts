const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";
const ANALYTICS_ENDPOINT = `${API_BASE}/api/analytics/event`;

export function trackEvent(eventType: string, metadata: Record<string, any> = {}) {
  if (!API_BASE) return;

  fetch(ANALYTICS_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event_type: eventType, metadata }),
    credentials: "include",
    keepalive: true,
  }).catch(() => {});
}

export function isAdminPath(path: string) {
  return /^\/admin(\.html|\.txt|\/|$)/.test(path);
}

function browserContext() {
  try {
    return {
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || undefined,
      lang: navigator.language || undefined,
    };
  } catch {
    return {};
  }
}

export function trackPageView(path: string) {
  if (typeof document === "undefined") return;
  if (isAdminPath(path)) return; // admin visits are not site traffic
  trackEvent("page_view", { path, referrer: document.referrer, ...browserContext() });
}
