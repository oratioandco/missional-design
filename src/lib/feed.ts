import rss from '@astrojs/rss';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Locale } from '../i18n/ui';
import { articles, feeds, site, type Article } from './articles';

const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = (html: string) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

async function pageHtml(container: AstroContainer, article: Article): Promise<string> {
  if (article.source.kind === 'public') return readFile(join(process.cwd(), article.source.file), 'utf8');
  const { default: Page } = await article.source.load();
  return container.renderToString(Page as Parameters<AstroContainer['renderToString']>[0], {
    request: new Request(`${site}${article.path}`),
  });
}

// Reads title, summary and full text from the page itself, so the feed never repeats an essay by hand.
async function toItem(container: AstroContainer, article: Article) {
  const url = `${site}${article.path}`;
  const html = await pageHtml(container, article);
  const body =
    html.match(/<article class="reflection"[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  const title = body?.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (!body || !title || !description) throw new Error(`Feed: missing body, <h1> or description in ${url}`);
  const content = body
    .replace(/<script\b[\s\S]*?<\/script>/g, '')
    .replace(/<style\b[\s\S]*?<\/style>/g, '')
    .replace(/<div class="breadcrumbs">[\s\S]*?<\/div>/, '')
    // The item already carries the title.
    .replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/, '')
    .replace(/\s(?:data-astro-[\w-]+|style)(?:="[^"]*")?/g, '')
    // Feed readers resolve links against the feed, not the page: make them absolute.
    .replace(/(\s(?:href|src))="#/g, `$1="${url}#`)
    .replace(/(\s(?:href|src))="\/(?!\/)/g, `$1="${site}/`)
    .trim();
  return {
    title: text(title),
    link: url,
    pubDate: new Date(`${article.datePublished}T00:00:00Z`),
    description: decode(description),
    content,
    customData: '<dc:creator>Tobias Treppmann</dc:creator>',
  };
}

export async function buildFeed(locale: Locale) {
  const feed = feeds[locale];
  const container = await AstroContainer.create();
  const items = await Promise.all(
    articles
      .filter((a) => a.locale === locale)
      .sort((a, b) => b.datePublished.localeCompare(a.datePublished))
      .map((a) => toItem(container, a)),
  );
  return rss({
    title: feed.title,
    description: feed.description,
    site: feed.home,
    items,
    xmlns: { atom: 'http://www.w3.org/2005/Atom', dc: 'http://purl.org/dc/elements/1.1/' },
    customData: [
      `<language>${feed.language}</language>`,
      `<atom:link href="${site}${feed.path}" rel="self" type="application/rss+xml"/>`,
    ].join(''),
    trailingSlash: true,
  });
}
