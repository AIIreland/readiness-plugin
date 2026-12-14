function nonempty(value: string | null | undefined, fallback: string): string {
  if (!(typeof value === 'string' && value !== '') || value.trim() === '') return fallback;
  return value;
}
const allowed = new Set([
  'p',
  'br',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'figure',
  'figcaption',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'pre',
  'code',
  'hr',
  'audio',
  'source',
  'details',
  'summary',
  'dl',
  'dt',
  'dd',
  'sup',
  'sub',
  'time',
]);
const drop = new Set([
  'script',
  'style',
  'form',
  'input',
  'button',
  'select',
  'textarea',
  'svg',
  'object',
  'embed',
  'noscript',
  'template',
  'link',
  'meta',
  'canvas',
]);
export function safeContentUrl(value: string, source: string): URL | null {
  try {
    const url = new URL(value, source);
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}
export function safeImageUrl(value: string, source: string): URL | null {
  const url = safeMediaUrl(value, source);
  if (!url) return null;
  if (
    ['aiireland.ie', 'www.aiireland.ie'].includes(url.hostname) &&
    url.pathname.startsWith('/wp-content/uploads/')
  ) {
    url.hostname = 'i0.wp.com';
    url.pathname = `/aiireland.ie${url.pathname}`;
  }
  return url;
}
function safeMediaUrl(value: string, source: string): URL | null {
  if (value.trim() === '') return null;
  const url = safeContentUrl(value, source);
  if (!url || !['http:', 'https:'].includes(url.protocol)) return null;
  url.protocol = 'https:';
  return url;
}
export function sanitizeContent(
  fragment: DocumentFragment,
  source: string,
  known: ReadonlySet<string>,
): string {
  const document = fragment.ownerDocument;
  for (const element of Array.from(fragment.querySelectorAll('*')))
    sanitizeElement(element, source, known);
  normalizeOutlineAndImages(fragment);
  const wrapper = document.createElement('div');
  wrapper.append(fragment);
  return wrapper.innerHTML;
}

function sanitizeElement(element: Element, source: string, known: ReadonlySet<string>): void {
  const tag = element.tagName.toLowerCase();
  const originalId = element.getAttribute('id');
  const id =
    typeof originalId === 'string' &&
    originalId !== '' &&
    /^[A-Za-z][A-Za-z0-9_:.-]{0,127}$/.test(originalId)
      ? `source-${originalId}`
      : null;
  if (drop.has(tag)) {
    element.remove();
    return;
  }
  if (tag === 'iframe' || tag === 'video') {
    replaceRecording(element, source);
    return;
  }
  if (!allowed.has(tag)) {
    unwrapElement(element, tag, id);
    return;
  }
  const attrs = new Map(
    Array.from(element.attributes, (attribute) => [attribute.name, attribute.value]),
  );
  for (const name of attrs.keys()) element.removeAttribute(name);
  if (typeof id === 'string' && id !== '') element.id = id;
  if (tag === 'a') sanitizeLink(element, attrs, source, known);
  if (tag === 'img') sanitizeImage(element, attrs, source);
  sanitizeMediaAndTable(element, attrs, source, tag);
}
function replaceRecording(element: Element, source: string): void {
  const document = element.ownerDocument;
  const url = safeMediaUrl(
    nonempty(
      element.getAttribute('src'),
      nonempty(element.querySelector('source')?.getAttribute('src'), ''),
    ),
    source,
  );
  if (url) {
    const link = document.createElement('a');
    if (
      ['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname) &&
      url.pathname.startsWith('/embed/')
    ) {
      const video = url.pathname.slice('/embed/'.length).split('/')[0] ?? '';
      url.hostname = 'www.youtube.com';
      url.pathname = '/watch';
      url.search = new URLSearchParams({ v: video }).toString();
    }
    if (url.hostname === 'open.spotify.com') url.pathname = url.pathname.replace('/embed/', '/');
    link.href = url.href;
    link.textContent = nonempty(element.getAttribute('title'), 'Open this recording');
    element.replaceWith(link);
  } else element.remove();
}
function sanitizeLink(
  element: Element,
  attrs: ReadonlyMap<string, string>,
  source: string,
  known: ReadonlySet<string>,
): void {
  const href = attrs.get('href');
  const url = typeof href === 'string' && href !== '' ? safeContentUrl(href, source) : null;
  if (url) {
    const local =
      url.hostname === 'aiireland.ie' &&
      known.has(url.pathname === '/' ? '/' : url.pathname.replace(/\/$/, ''));
    const hash = /^#[A-Za-z][A-Za-z0-9_:.-]{0,127}$/.test(url.hash)
      ? `#source-${url.hash.slice(1)}`
      : url.hash;
    const samePage =
      url.origin === new URL(source).origin && url.pathname === new URL(source).pathname;
    const destination = local ? `${url.pathname}${url.search}${hash}` : url.href;
    element.setAttribute('href', samePage && hash !== '' ? hash : destination);
  } else element.replaceWith(...element.childNodes);
}
function sanitizeImage(element: Element, attrs: ReadonlyMap<string, string>, source: string): void {
  const raw = nonempty(attrs.get('src'), nonempty(attrs.get('data-src'), ''));
  if (raw === '') {
    element.remove();
    return;
  }
  const url = safeImageUrl(raw, source);
  if (!url || attrs.get('width') === '1' || attrs.get('height') === '1') {
    element.remove();
    return;
  }
  element.setAttribute('src', url.href);
  element.setAttribute(
    'alt',
    nonempty(attrs.get('alt'), 'Image from the original AI Ireland publication'),
  );
  element.setAttribute('loading', 'lazy');
  element.setAttribute('decoding', 'async');
}
function sanitizeMediaAndTable(
  element: Element,
  attrs: ReadonlyMap<string, string>,
  source: string,
  tag: string,
): void {
  if (tag === 'audio') {
    element.setAttribute('controls', '');
    element.setAttribute('preload', 'none');
  }
  if (tag === 'audio' || tag === 'source') {
    const url = safeMediaUrl(nonempty(attrs.get('src'), ''), source);
    if (url) element.setAttribute('src', url.href);
    else if (tag === 'source') element.remove();
  }
  for (const name of ['colspan', 'rowspan']) {
    const value = attrs.get(name);
    if (
      (tag === 'td' || tag === 'th') &&
      typeof value === 'string' &&
      value !== '' &&
      /^[1-9]\d?$/.test(value)
    )
      element.setAttribute(name, value);
  }
}
function normalizeOutlineAndImages(fragment: DocumentFragment): void {
  const document = fragment.ownerDocument;
  for (const audio of Array.from(fragment.querySelectorAll('audio')))
    if (!audio.hasAttribute('src') && !audio.querySelector('source[src]')) audio.remove();
  let level = 1;
  for (const heading of Array.from(fragment.querySelectorAll('h2,h3,h4,h5,h6'))) {
    const next = Math.min(Number(heading.tagName.slice(1)), level + 1);
    level = next;
    if (heading.tagName.toLowerCase() !== `h${String(next)}`) {
      const replacement = document.createElement(`h${String(next)}`);
      if (heading.id !== '') replacement.id = heading.id;
      replacement.append(...heading.childNodes);
      heading.replaceWith(replacement);
    }
  }
  for (const image of Array.from(fragment.querySelectorAll('img'))) {
    if (image.closest('a') && image.parentElement?.textContent.trim() === '') {
      image
        .closest('a')
        ?.setAttribute('aria-label', nonempty(image.getAttribute('alt'), 'View publication image'));
    }
  }
}

function unwrapElement(element: Element, tag: string, id: string | null): void {
  const document = element.ownerDocument;
  if (tag === 'h1') {
    const heading = document.createElement('h2');
    if (typeof id === 'string' && id !== '') heading.id = id;
    heading.append(...element.childNodes);
    element.replaceWith(heading);
  } else {
    if (typeof id === 'string' && id !== '') {
      const anchor = document.createElement('span');
      anchor.id = id;
      element.before(anchor);
    }
    element.replaceWith(...element.childNodes);
  }
}
