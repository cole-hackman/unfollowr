import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/pageMeta';

type Page = { path: string; lastModified: string; weekly?: boolean; priority: number };

// `lastModified` is the day the visible text of the page last changed, from
// the git history. Update it when you change what a page says, not for
// styling or metadata: search engines ignore dates that move on every deploy.
const PAGES: Page[] = [
  { path: '', lastModified: '2026-12-25', weekly: true, priority: 1.0 },
  { path: '/privacy', lastModified: '2026-12-24', priority: 0.5 },
  { path: '/terms', lastModified: '2025-09-22', priority: 0.5 },
  { path: '/guides', lastModified: '2025-12-23', weekly: true, priority: 0.8 },
  { path: '/guides/how-to-see-who-doesnt-follow-you-instagram', lastModified: '2026-12-25', priority: 0.9 },
  { path: '/guides/instagram-unfollower-tools-safe', lastModified: '2026-12-24', priority: 0.8 },
  { path: '/guides/download-instagram-followers-data', lastModified: '2026-12-25', priority: 0.8 },
  { path: '/blog', lastModified: '2026-04-05', weekly: true, priority: 0.8 },
  { path: '/blog/instagram-data-analysis-track-unfollows-securely', lastModified: '2026-12-24', priority: 0.9 },
  { path: '/blog/instagram-celebrity-followers-value-myths-impact', lastModified: '2026-12-24', priority: 0.8 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(({ path, lastModified, weekly, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: weekly ? 'weekly' : 'monthly',
    priority,
  }));
}
