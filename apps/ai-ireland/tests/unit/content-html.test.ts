// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { safeContentUrl, safeImageUrl, sanitizeContent } from '../../apps/worker/src/content-html';
function sanitize(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html;
  return sanitizeContent(
    template.content,
    'https://aiireland.ie/source/',
    new Set(['/about', '/post']),
  );
}
describe('public content import sanitization', () => {
  it('preserves same-origin recordings and nested audio sources without inventing a page source', () => {
    const html = sanitize(
      '<video src="/recording.mp4"></video><video src=" "><source src="/nested.mp4"></video><audio><source src="/episode.mp3"></audio>',
    );
    const template = document.createElement('template');
    template.innerHTML = html;
    expect(Array.from(template.content.querySelectorAll('a'), (link) => link.href)).toEqual([
      'https://aiireland.ie/recording.mp4',
      'https://aiireland.ie/nested.mp4',
    ]);
    expect(template.content.querySelector('audio')?.getAttribute('src')).toBeNull();
    expect(template.content.querySelector('source')?.getAttribute('src')).toBe(
      'https://aiireland.ie/episode.mp3',
    );
  });
  it('matches the HTTPS media policy and omits empty or unsafe media', () => {
    const html = sanitize(
      '<audio src="http://audio.example/episode.mp3"></audio><audio><source src="http://audio.example/alternate.ogg"></audio><audio src=" "><source></audio><audio src="javascript:bad()"></audio><iframe></iframe><video src=" "></video><video src="mailto:person@example.com"></video>',
    );
    expect(html).toContain('src="https://audio.example/episode.mp3"');
    expect(html).toContain('src="https://audio.example/alternate.ogg"');
    expect(html).not.toMatch(/http:|javascript:|mailto:|aiireland.ie\/source/);
    const template = document.createElement('template');
    template.innerHTML = html;
    expect(template.content.querySelectorAll('audio')).toHaveLength(2);
    expect(template.content.querySelectorAll('a')).toHaveLength(0);
  });
  it('preserves article text and safe links while removing executable markup and tracking pixels', () => {
    const html = sanitize(
      '<section><h1 onclick="bad()">A title</h1><h6>Details</h6><p style="color:red">Full <strong>article</strong> text.</p><script>bad()</script><style>.bad{}</style><form><input name="secret"></form><svg><path></path></svg><a href="/about/" onclick="bad()">About</a><a href="https://example.com/resource">External</a><a href="javascript:bad()">Bad link text</a><a>No link</a><img src="https://pixel.example/pixel" width="1"><img src="javascript:bad()"><img src="https://image.example/photo.jpg" alt="Workshop" onerror="bad()"><table><tr><th colspan="2">Heading</th><td rowspan="invalid">Cell</td></tr></table></section>',
    );
    expect(html).toContain('<h2>A title</h2><h3>Details</h3>');
    expect(html).toContain('Full <strong>article</strong> text.');
    expect(html).toContain('href="/about/"');
    expect(html).toContain('https://example.com/resource');
    expect(html).toContain('Bad link text');
    expect(html).not.toMatch(/script|javascript|onclick|onerror|style=|pixel|<form|<svg/);
    expect(html).toContain('colspan="2"');
    expect(html).not.toContain('rowspan=');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('alt="Workshop"');
  });
  it('keeps accessible media destinations without embedding third-party scripts or frames', () => {
    const html = sanitize(
      '<iframe src="https://www.youtube.com/embed/abc" title="Watch the interview"></iframe><iframe src="https://embed.example/episode"></iframe><iframe src="https://open.spotify.com/embed/episode/abc"></iframe><iframe src="/same-origin-widget"></iframe><iframe src="javascript:bad()"></iframe><video><source src="https://video.example/film.mp4"></video><video src="/local.mp4"></video><audio src="https://audio.example/episode.mp3"><source src="https://audio.example/episode.ogg"></audio><audio src="javascript:bad()"></audio><a href="https://image.example/large.jpg"><img data-src="/photo.jpg"></a><a href="/post/"><img src="https://image.example/pic.jpg" alt="An award"><span>Read the story</span></a>',
    );
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('<video');
    expect(html).toContain('Watch the interview');
    expect(html).toContain('https://www.youtube.com/watch?v=abc');
    expect(html).toContain('https://open.spotify.com/episode/abc');
    expect(html).toContain('Open this recording');
    expect(html).toContain('controls="" preload="none"');
    expect(html).toContain('https://audio.example/episode.mp3');
    expect(html).toContain('https://aiireland.ie/photo.jpg');
    expect(html).toContain('aria-label="Image from the original AI Ireland publication"');
    expect(html).not.toContain('javascript:');
  });
  it('preserves section navigation without clobbering the new shell', () => {
    const html = sanitize(
      '<div id="overview"><h1 id="title">Title</h1><h6 id="details">Details</h6><p id="valid"><a href="#details">Jump</a></p><p id="bad id">Text</p><img></div>',
    );
    expect(html).toContain('id="source-overview"');
    expect(html).toContain('id="source-title"');
    expect(html).toContain('id="source-details"');
    expect(html).toContain('href="#source-details"');
    expect(html).not.toContain('id="bad id"');
  });
  it('uses the source WordPress image CDN for uploads on mobile and preserves safe other hosts', () => {
    expect(
      safeImageUrl('/wp-content/uploads/2026/photo.png', 'https://aiireland.ie/article/')?.href,
    ).toBe('https://i0.wp.com/aiireland.ie/wp-content/uploads/2026/photo.png');
    expect(
      safeImageUrl('https://i0.wp.com/aiireland.ie/photo.png?fit=640%2C360', 'https://aiireland.ie')
        ?.href,
    ).toContain('?fit=640%2C360');
    expect(safeImageUrl('http://images.example/photo.png', 'https://aiireland.ie')?.href).toBe(
      'https://images.example/photo.png',
    );
    expect(safeImageUrl('mailto:person@example.com', 'https://aiireland.ie')).toBeNull();
    expect(safeImageUrl('javascript:bad()', 'https://aiireland.ie')).toBeNull();
  });
  it('restricts URL protocols and accepts useful resource/contact links', () => {
    expect(safeContentUrl('https://[', 'https://aiireland.ie')).toBeNull();
    expect(safeContentUrl('data:text/html,bad', 'https://aiireland.ie')).toBeNull();
    expect(safeContentUrl('javascript:alert(1)', 'https://aiireland.ie')).toBeNull();
    expect(safeContentUrl('mailto:mark@aiireland.ie', 'https://aiireland.ie')?.protocol).toBe(
      'mailto:',
    );
    expect(safeContentUrl('tel:+353123', 'https://aiireland.ie')?.protocol).toBe('tel:');
    expect(safeContentUrl('http://example.com/photo', 'https://aiireland.ie')?.protocol).toBe(
      'http:',
    );
  });
});
