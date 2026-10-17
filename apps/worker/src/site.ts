import { arrow, forward, marketingPages, sourceLinks } from './site-content';
import type { MarketingPage } from './site-content';
import { escapeHtml } from './html';
import { marketingStyles } from './ui.generated';
const navigation = [
  { href: '/workshops', label: 'Workshops', section: 'workshops' },
  { href: '/speaking', label: 'Speaking', section: 'speaking' },
  { href: '/podcast', label: 'Podcast', section: 'podcast' },
  { href: '/research', label: 'Research', section: 'research' },
  { href: '/about', label: 'About', section: 'about' },
];
const logoUrl = '/brand/ai-ireland.png';
const brandLogo = `<img class="site-logo" src="${logoUrl}" alt="AI Ireland" width="480" height="466" decoding="async">`;
function navigationLinks(section: string, path: string): string {
  return navigation
    .map(
      ({ href, label, section: key }) =>
        `<a href="${href}"${section === key ? ` aria-current="${href === path ? 'page' : 'location'}"` : ''}>${label}</a>`,
    )
    .join('');
}
export function marketingPage(path: string): Response | null {
  const trimmed = path === '/' || path === '' ? '/' : path.replace(/\/$/, '');
  const canonical = trimmed;
  const selected = Object.hasOwn(marketingPages, canonical) ? marketingPages[canonical] : undefined;
  if (!selected) return null;
  return renderMarketingPage(selected, canonical);
}
export function renderMarketingPage(selected: MarketingPage, canonical: string): Response {
  const nav = navigationLinks(selected.section, canonical);
  const footer = `<footer class="site-footer"><div class="site-wrap"><div class="site-footer-top"><div><p class="site-kicker">A note from AI Ireland</p><h2>Stay curious. <br><em>Stay in the conversation.</em></h2></div><a class="site-text-link" href="${sourceLinks.newsletter}">Join the newsletter ${arrow}</a></div><div class="site-footer-links"><div><p class="site-kicker">Learn &amp; apply</p><a href="/training">AI training</a><a href="/workshops">Executive workshops</a><a href="/speaking">Keynote speaking</a><a href="/membership">Membership</a></div><div><p class="site-kicker">Explore &amp; discover</p><a href="/podcast">The AI Ireland Podcast</a><a href="/research">Leadership research</a><a href="/awards">AI Awards</a><a href="/resources">Resources &amp; books</a><a href="/library">Complete site index</a></div><div><p class="site-kicker">Keep in touch</p><a href="mailto:mark@aiireland.ie">mark@aiireland.ie</a><a href="https://www.linkedin.com/company/12625750/">LinkedIn ${arrow}</a><a href="https://www.instagram.com/aiawardsirl/">Instagram ${arrow}</a><a href="/contact">Contact ${forward}</a></div></div><details class="site-more"><summary>More from AI Ireland <span aria-hidden="true">+</span></summary><div><a href="/news">News &amp; insights ${arrow}</a><a href="/newsroom/">Newsroom ${arrow}</a><a href="/ai-ireland-careers/">Careers ${arrow}</a><a href="/success-stories/">Speaking success stories ${arrow}</a><a href="${sourceLinks.euAct}">EU AI Act hub ${arrow}</a><a href="https://www.facebook.com/aiawardsirl/">Facebook ${arrow}</a><a href="https://twitter.com/aiawardsirl">X ${arrow}</a><a href="https://www.tiktok.com/@aiawards_irl?lang=en">TikTok ${arrow}</a><a href="https://open.spotify.com/show/0BSnufcpLFsqIepZmJN0Pp">Spotify ${arrow}</a><a href="https://podcasts.apple.com/cz/podcast/ai-ireland-podcast/id1378105318">Apple Podcasts ${arrow}</a></div></details><div class="site-footer-bottom"><a href="/" aria-label="AI Ireland home">${brandLogo}</a><span>Increasing the use of AI for the benefit of society in Ireland.</span><div><a href="https://aiireland.ie/privacy-policy/">Website privacy</a><a href="/privacy">App privacy</a><a href="/terms">App terms</a><a href="/preview">Readiness app ${arrow}</a><a href="/account">My assessments</a></div><p>© 2026 AI Ireland</p></div></div></footer>`;
  const closing =
    selected.section === 'contact'
      ? ''
      : `<section class="site-closing site-wrap"><p class="site-kicker">It starts with a conversation</p><h2>What could AI change <br>for <em>your organisation?</em></h2><a class="site-button" href="/contact">Let’s talk ${forward}</a></section>`;
  return new Response(
    `<!doctype html><html lang="en-IE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${escapeHtml(selected.description)}"><meta name="theme-color" content="#f7f6f0"><link rel="icon" type="image/png" href="${logoUrl}"><meta property="og:title" content="${escapeHtml(selected.title)} · AI Ireland"><meta property="og:description" content="${escapeHtml(selected.description)}"><title>${escapeHtml(selected.title)} · AI Ireland</title><style>${marketingStyles}</style></head><body class="site"><a class="site-skip" href="#main">Skip to content</a><header class="site-header site-wrap"><a class="site-brand" href="/" aria-label="AI Ireland home">${brandLogo}</a><nav class="site-desktop-nav" aria-label="Main navigation">${nav}</nav><details class="site-mobile-menu"><summary>Menu <span aria-hidden="true">+</span></summary><nav aria-label="Mobile navigation">${nav}<a href="/training">All training</a><a href="/membership">Membership</a><a href="/resources">Resources</a></nav></details><a class="site-header-contact" href="/contact"${selected.section === 'contact' ? ' aria-current="page"' : ''}>Let’s talk ${arrow}</a></header><main id="main">${selected.content}${closing}</main>${footer}</body></html>`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy':
          "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
      },
    },
  );
}
