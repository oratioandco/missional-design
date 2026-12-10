// Published essays for the RSS feeds (/rss.xml in English, /de/rss.xml in German).
// Title, description and full text are read from the built page at build time, so
// nothing here repeats an essay's words. Add an essay when it is published and
// listed on /blog/ or /de/blog/; drafts and noindex pages stay out.
// Dates: the day each essay first went live on missional.design (the merge to master that published it).

import type { Locale } from '../i18n/ui';

export type ArticleSource =
  /** An Astro page in src/pages. */
  | { kind: 'page'; load: () => Promise<{ default: unknown }> }
  /** Public HTML imported from the reference checkout (public/…/index.html). */
  | { kind: 'public'; file: string };

export interface Article {
  locale: Locale;
  /** Site path with trailing slash; the absolute URL is the feed item's link and guid. */
  path: string;
  /** ISO date (YYYY-MM-DD) of first publication. */
  datePublished: string;
  source: ArticleSource;
}

export const site = 'https://missional.design';

export const articles: Article[] = [
  {
    locale: 'en',
    path: '/blog/open/',
    datePublished: '2026-12-09',
    source: { kind: 'page', load: () => import('../pages/blog/open.astro') },
  },
  {
    locale: 'en',
    path: '/blog/who-does-the-thinking/',
    datePublished: '2026-11-25',
    source: { kind: 'page', load: () => import('../pages/blog/who-does-the-thinking.astro') },
  },
  {
    locale: 'en',
    path: '/blog/which-rock/',
    datePublished: '2026-10-15',
    source: { kind: 'page', load: () => import('../pages/blog/which-rock.astro') },
  },
  {
    locale: 'en',
    path: '/calling/rocks/',
    datePublished: '2026-10-12',
    source: { kind: 'public', file: 'public/calling/rocks/index.html' },
  },
  {
    locale: 'en',
    path: '/calling/',
    datePublished: '2026-10-12',
    source: { kind: 'public', file: 'public/calling/index.html' },
  },
  {
    locale: 'en',
    path: '/blog/churches-and-startups/',
    datePublished: '2026-04-14',
    source: { kind: 'page', load: () => import('../pages/blog/churches-and-startups.astro') },
  },
  {
    locale: 'de',
    path: '/de/blog/open/',
    datePublished: '2026-12-09',
    source: { kind: 'page', load: () => import('../pages/de/blog/open.astro') },
  },
  {
    locale: 'de',
    path: '/de/blog/who-does-the-thinking/',
    datePublished: '2026-11-25',
    source: { kind: 'page', load: () => import('../pages/de/blog/who-does-the-thinking.astro') },
  },
  {
    locale: 'de',
    path: '/de/blog/which-rock/',
    datePublished: '2026-10-15',
    source: { kind: 'page', load: () => import('../pages/de/blog/which-rock.astro') },
  },
  {
    locale: 'de',
    path: '/de/blog/churches-and-startups/',
    datePublished: '2026-04-14',
    source: { kind: 'page', load: () => import('../pages/de/blog/churches-and-startups.astro') },
  },
];

export const feeds: Record<Locale, { path: string; title: string; description: string; language: string; home: string }> = {
  en: {
    path: '/rss.xml',
    title: 'Missional by Design – Writing',
    description: 'Essays on missional design, digital formation and the calling of people who build technology for faith.',
    language: 'en',
    home: `${site}/blog/`,
  },
  de: {
    path: '/de/rss.xml',
    title: 'Missional by Design – Texte',
    description: 'Essays über missionale Gestaltung, digitale Prägung und die Berufung derer, die Technologie für den Glauben entwickeln.',
    language: 'de',
    home: `${site}/de/blog/`,
  },
};

/** The publication date shown on essay cards and essay pages, e.g. "November 25, 2026" / "25. November 2026". */
export function publishedLabel(path: string, lang: Locale): string | undefined {
  const a = articles.find((x) => x.path === path);
  if (!a) return undefined;
  return new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${a.datePublished}T00:00:00Z`));
}
