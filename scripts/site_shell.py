"""One header, one footer and one name on every page, composed at build time.

The content lives in public/assets/editorial/site-shell.json (plus research-navigation.json and canvas-menu.json for
the App library and Canvas menus). src/components/SiteNav.astro and SiteFooter.astro render it for Astro pages;
this module renders the English set into imported reference pages in dist/. Imported source HTML stays unchanged."""
from html import escape
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parent.parent
ED = ROOT / 'public/assets/editorial'
SHELL = json.loads((ED / 'site-shell.json').read_text())
MENUS = {
    'library': json.loads((ED / 'research-navigation.json').read_text()),
    'canvas': [i for i in json.loads((ED / 'canvas-menu.json').read_text()) if i.get('only', 'en') == 'en'],
    'principles': SHELL['principles_menu'],
}
MENU_LABELS = {'library': 'App library', 'canvas': 'Canvas for churches and mission', 'principles': 'Principles and research'}
CHEVRON = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>'
SEARCH_ICON = ('<svg viewBox="0 0 256 256" width="16" height="16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"/></svg>')
OLD_NAME = 'Bible &amp; Faith Patterns'
NAME = 'Missional by Design'


def nav(rel):
    """The English header items for the page at dist/<rel>/index.html (rel '' is the home page)."""
    path = '/' + (rel + '/' if rel and rel != '.' else '')
    bare = path.rstrip('/') or '/'
    out = []
    for item in SHELL['nav']['en']:
        kind = item.get('type')
        matched = bool(item.get('match') and re.search(item['match'], path))
        if kind == 'sep':
            out.append('<span class="nav-sep" aria-hidden="true"></span>')
        elif kind == 'patterns':
            cur = ' aria-current="page"' if bare == '/patterns' else ' aria-current="location"' if re.match(r'^/(patterns|topics)(/|$)', path) else ''
            out.append('<a href="'+item['href']+'" data-patterns-menu'+cur+'>'+escape(item['label'])+'</a>')
        elif kind == 'menu':
            links = ''.join('<a href="'+i['href']+'"'+(' aria-current="page"' if i['href'].split('#')[0].rstrip('/') == bare else '')+'><strong>'+escape(i['label'])+'</strong><span>'+escape(i['description'])+'</span></a>'
                            for i in MENUS[item['menu']])
            out.append('<details class="research-menu" data-site-menu="'+item['menu']+'"><summary'+(' class="is-current"' if matched else '')+'>'+escape(item['label'])+CHEVRON+'</summary>'
                       '<div class="research-menu-links" role="group" aria-label="'+MENU_LABELS[item['menu']]+'">'+links+'</div></details>')
        else:
            cur = ' aria-current="page"' if bare == item['href'].rstrip('/') else ' aria-current="location"' if matched else ''
            if kind == 'search':
                out.append('<a class="nav-search" href="'+item['href']+'"'+cur+'>'+SEARCH_ICON+'<span>'+escape(item['label'])+'</span></a>')
            else:
                out.append('<a href="'+item['href']+'"'+cur+(' data-site-about' if item.get('about') else '')+'>'+escape(item['label'])+'</a>')
    return ''.join(out)


def footer(prefix='e-', colophon=''):
    """The footer for imported pages; same markup as SiteFooter.astro with the reference's wrapper class."""
    f = SHELL['footer']['en']
    cls = 'e-foot' if prefix else 'foot'
    groups = ''.join('<nav class="sf-col" aria-label="'+escape(g['title'])+'"><b>'+escape(g['title'])+'</b>'
                     + ''.join('<a href="'+h+'">'+escape(t)+'</a>' for t, h in g['links'])+'</nav>' for g in f['groups'])
    return ('<footer class="'+cls+' site-foot"><div class="'+prefix+'wrap sf-g"><div class="sf-who">'
            '<img class="on-light" src="/assets/brand/wordmark-rule-horizontal-light.svg" alt="Missional by Design" width="135" height="20">'
            '<img class="on-dark" src="/assets/brand/wordmark-rule-horizontal-dark.svg" alt="Missional by Design" width="135" height="20">'
            '<p>'+escape(f['line'])+'</p><p>'+escape(f['blurb'])+'</p><p>© 2026</p></div>'+groups
            + ('<div class="sf-colophon">'+colophon+'</div>' if colophon else '')+'</div></footer>')


LANG_LINK = ('<span class="e-lang-note shell-lang" role="group" aria-label="Language"><span class="lang-current" aria-current="true" title="English">EN</span>'
             '<span aria-hidden="true">/</span><a href="/de/" lang="de" hreflang="de" title="Zur deutschen Startseite (diese Seite gibt es nur auf Englisch)">DE</a></span>')


def imported(text, rel):
    """Swap an imported reference page's header items, sub-bar and footer for the shared ones."""
    start = text.find('<nav class="e-nav"')
    if start < 0 or 'data-site-menu' in text:
        return text
    open_end = text.find('>', start) + 1
    meta = text.find('<span class="e-meta">', open_end)
    assert meta > 0, 'Header meta missing: ' + rel
    text = text[:open_end] + nav(rel) + text[meta:]
    text = re.sub(r'<span class="e-lang-note"[^>]*>EN</span>', LANG_LINK, text, count=1)
    # The second bar repeated the main menu under the old name; its links now live in the menus and the footer.
    text = re.sub(r'<nav class="e-subnav"[^>]*>.*?</div></nav>', '', text, count=1, flags=re.S)
    a = text.find('<footer class="e-foot">')
    if a >= 0:
        b = text.find('</footer>', a) + len('</footer>')
        colo = re.search(r'<div class="e-colophon">(.*?)</div>', text[a:b], re.S)
        text = text[:a] + footer('e-', colo.group(1) if colo else '') + text[b:]
    if '/assets/editorial/site-shell.css' not in text:
        text = text.replace('</head>', '<link rel="stylesheet" href="/assets/editorial/site-shell.css?v=1"></head>', 1)
    return text


def brand(text):
    """One public name: titles, share metadata and labels say Missional by Design; Patterns is a section."""
    text = re.sub(r'(<title>[^<]*?) · ' + re.escape(OLD_NAME) + '</title>', r'\1 · ' + NAME + '</title>', text, count=1)
    text = text.replace('<title>' + OLD_NAME + '</title>', '<title>Patterns · ' + NAME + '</title>')
    text = text.replace('<meta property="og:site_name" content="' + OLD_NAME + '">', '<meta property="og:site_name" content="' + NAME + '">')
    text = re.sub(r'(<meta property="og:image:alt" content="[^"]*?) · ' + re.escape(OLD_NAME) + '"', r'\1 · ' + NAME + '"', text)
    return text


def searchable(text, rel):
    """Mark the main content for Pagefind, so site search covers writing, patterns, guides and principles too.
    Pages that already mark themselves (the library) or opt out, redirects, noindex pages and demos are left alone."""
    if (rel.startswith('demos') or rel in ('search', '404') or 'data-pagefind-body' in text or 'data-pagefind-ignore="all"' in text
            or 'content="noindex"' in text or 'http-equiv="refresh"' in text.lower()):
        return text
    return re.sub(r'<main\b', '<main data-pagefind-body data-pagefind-filter="section:'+section(rel)+'"', text, count=1)


SECTIONS = [(r'^(patterns|examples|scenarios|topics)(/|$)', 'Patterns'), (r'^guides(/|$)', 'Guides'),
            (r'^(framework|principles|building-tools|de/framework)(/|$)', 'Principles'), (r'^(blog|calling|de/blog)(/|$)', 'Writing'),
            (r'^research(/|$)', 'Research'), (r'^(missional-canvas|canvas-guide|ministry-model-canvas|de/canvas-guide|de/ministry-model-canvas)(/|$)', 'Canvas')]


def section(rel):
    """The search result group for a page; library pages carry their own kind filter."""
    return next((name for pattern, name in SECTIONS if re.search(pattern, rel)), 'Pages')
