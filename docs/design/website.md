# AI Ireland website refresh

## Direction and scope

Updated on 2026-10-17 as the placeholder public website in this repository. The homepage and ten main pages carry the source site's services, people, resources and calls to action in edited, shorter copy. The full public article, episode and page archive is imported beneath the same editorial shell. Bookings, newsletter submissions, existing contact forms and checkout remain linked to their original services. This is a public content snapshot, not a change to the AIIreland.ie domain or a replacement for its WordPress administration.

The header, footer and browser icon use the official AI Ireland circuit-board logo from the source website. The Awards page uses the official AI Awards wordmark on a dark brand panel. Colours and proportions are preserved; the replacement text-based `ai/ireland.` mark has been removed.

The visual direction is a quiet editorial publication: warm paper, forest-green ink, a restrained clay accent, system serif headlines, generous space, fine rules and real photographs. Podcast thumbnails are presented in monochrome. A small code-native botanical drawing and a typographic research illustration provide visual detail. The research illustration is a new editorial treatment, not a reproduction of the PDF cover. There are no generated people, floating chat bubbles, gradients, decorative dashboard cards or new marketing claims.

The public website is independent of the ChatGPT component's design tokens. App, account, consent, privacy and terms flows retain their existing implementation. The generated embedded assessment HTML was compared with the live pre-change preview and matched byte for byte before the website deployment. A separate concurrent loading investigation later substituted a temporary diagnostic; see the staging record for that distinction.

## Content sources and routing

The source homepage was retrieved directly and its public navigation, content, image URLs and outbound links were audited. Public primary pages were inspected on 2026-10-17. Several requests initially received rate limits; the successful page responses and official source navigation provided the content inventory. No credentials or private pages were used.

| Local page    | Original source                                                                                                                                                                                           | Content retained                                                                                                                                        |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`           | [Homepage](https://aiireland.ie/)                                                                                                                                                                         | Workshops/keynotes, introduction video, Context Brief, review/application counts, five adoption routes, two featured episodes, research, survey and 5Ps |
| `/training`   | [AI training](https://aiireland.ie/ai-ireland-training/), [productivity](https://aiireland.ie/generative-ai-productivity-training/)                                                                       | Leadership/team formats, literacy, prompting, tools, workflows, department/industry training and governance                                             |
| `/workshops`  | [Executive workshops](https://aiireland.ie/core-ai-executive-training/), [AI in Practice](https://aiireland.ie/ai-leaders-lab/)                                                                           | Strategy, board governance, prototyping, 5Ps, private session arrangements and individual workshop details                                              |
| `/speaking`   | [Speaking](https://aiireland.ie/presentation/)                                                                                                                                                            | Mark Kelly, business topics, audience outcomes, event planning, RTÉ/Newstalk commentary and links to experience/enquiries                               |
| `/podcast`    | [Podcast archive](https://aiireland.ie/podcast/), homepage episode links                                                                                                                                  | E249 with Ian Kiely, Fergal Reid/Intercom conversation, Spotify/Apple and full archive                                                                  |
| `/research`   | [Published research](https://aiireland.ie/ai-ireland-2026-the-state-of-ai-in-irish-business-3/), homepage research section                                                                                | Published 130-leader edition, report subjects, forthcoming second edition, survey partner and participation link                                        |
| `/about`      | [About](https://aiireland.ie/about/)                                                                                                                                                                      | Purpose, practical capability, leadership direction, responsible adoption, founder and framework                                                        |
| `/membership` | [Membership](https://aiireland.ie/our-services/)                                                                                                                                                          | 100+ case studies, subject categories, 20+ events, Principal/Gold/Silver and membership enquiries                                                       |
| `/awards`     | [AI Awards](https://aiireland.ie/ai-awards/)                                                                                                                                                              | Established 2018, industry/academia, recognition, community and sponsorship                                                                             |
| `/resources`  | Source navigation, [Context Brief](https://aiireland.ie/context-brief/), [EU AI Act hub](https://aiireland.ie/the-eu-ai-act/), [newsletter](https://aiireland.ie/subscribe-to-the-ai-ireland-newsletter/) | Research, tools, official hub, news archive, four books and real subscription destination                                                               |
| `/contact`    | [Contact](https://aiireland.ie/contact/)                                                                                                                                                                  | Public contact email, collaboration/speaking information, existing form and respectful-contact guidance                                                 |

Every imported record is generated at its original WordPress path and at a stable ID mirror. Curated main routes such as `/about` and `/contact` take precedence; their complete original page bodies remain available through `/library` and the ID mirrors. The public footer retains links to news, newsroom, careers, speaking success stories and the source social channels. Website privacy links to the source policy; app privacy/terms remain local and describe the actual assessment service.

### Time-sensitive source details

The homepage reported 796+ Google reviews, 1,300 reviewed awards applications and 300 responses for the second survey. These are source snapshot claims, not live counters. The source distinguishes the already published report based on 130 leaders from a second edition announced for October 2026; the redesign preserves that distinction and does not announce its publication. The published AI in Practice sessions on 30 September and 5 October 2026 are explicitly past sessions, with future availability directed to Mark. The listed individual workshop price is €495; no new availability or checkout is invented.

## Photography provenance

These are existing AI Ireland source assets, not newly generated images. Originals are retained in `apps/worker/assets/source/`. Production derivatives preserve composition and are resized/encoded with Sharp to WebP; their combined size is 185,388 bytes before base64. The build embeds these four assets in curated server-rendered pages. Imported archive images and native audio retain their original HTTPS hosting and therefore make requests to those original hosts. The whole media library is not duplicated or promised available offline.

| Asset                 | Source                                                                                                                               | Optimized file                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Workshop              | [Source image](https://i0.wp.com/aiireland.ie/wp-content/uploads/2026/09/ExecutiveWorkshops.webp?resize=1400%2C788&quality=85&ssl=1) | [workshop.webp](../../apps/worker/assets/workshop.webp)                 |
| Mark speaking         | [Source image](https://i0.wp.com/aiireland.ie/wp-content/uploads/2026/09/MKTransformationLEO.jpg?resize=1200%2C800&quality=85&ssl=1) | [mark-speaking.webp](../../apps/worker/assets/mark-speaking.webp)       |
| E249                  | [Source thumbnail](https://i.ytimg.com/vi/yU1Ty85HaVM/hqdefault.jpg)                                                                 | [podcast-drones.webp](../../apps/worker/assets/podcast-drones.webp)     |
| Intercom conversation | [Source thumbnail](https://i.ytimg.com/vi/OQFHQ2e02Rg/hqdefault.jpg)                                                                 | [podcast-intercom.webp](../../apps/worker/assets/podcast-intercom.webp) |

No remote fonts, embeds, tracking scripts or fake submission forms are introduced. The introduction video opens its real YouTube destination. Newsletter and contact form links open the existing source forms; email links use the source's public `mark@aiireland.ie` address.

### Official brand assets

Retrieved from the live official websites on 2026-10-17. Source files are retained; no generated or redrawn logo is used. The AI Ireland source URL returns a transparent PNG despite its `.webp` filename; it is retained unchanged as a 480×466 PNG. The 255×41 AI Awards WebP is used unchanged. The build copies both assets into the shared `/brand/` static asset directory for local delivery and browser caching. The header/footer and browser icon reference those same files throughout the site and archive. No third-party logo request is required. Logo links retain descriptive accessible names and visible keyboard focus.

| Brand      | Official source                                                                                                                            | Local asset                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| AI Ireland | [Current source-site logo](https://i0.wp.com/aiireland.ie/wp-content/uploads/2023/04/cropped-ai_ireland_logo-6-1.webp?fit=480%2C466&ssl=1) | [ai-ireland-logo.png](../../apps/worker/assets/ai-ireland-logo.png) |
| AI Awards  | [Current Awards-site header logo](https://aiawards.ie/wp-content/uploads/ai-awards-homepage-speed-20260918/header-logo-q85.webp)           | [ai-awards-logo.webp](../../apps/worker/assets/ai-awards-logo.webp) |

## Complete public archive

The public WordPress REST API at `https://public-api.wordpress.com/wp/v2/sites/aiireland.ie/` provides the source snapshot. All pagination was fetched and checked against reported collection counts and unique IDs. Checked-in gzip snapshots retain the complete API content, including original markup, while the public output uses sanitized semantic HTML.

- 524 posts and 114 pages, plus one public workshop product: **639 records**.
- 246 identified podcast/series entries, detected from numbered episode titles or the podcast category. This is an editorial classification, not a separate authoritative source collection.
- 44 categories and 1,291 tags, with local taxonomy browsing.
- 549 featured-image records are included. Source WordPress upload images use its existing `i0.wp.com` CDN, which avoids the direct origin's mobile image blocking; other source image hosts are retained. No images are generated or replaced with stock imagery.
- The public portfolio, payment-product and subscription collections were empty. WordPress presentation templates, private orders, form responses and administration records are outside public website content.

`/news` lists every post, `/podcasts` lists identified episodes and `/library` lists all publications and source pages. Search covers titles, excerpts, authors and categories; it is not full-body search. Filters and pagination use native GET forms, with bounded validated inputs. Archive pages preserve publication dates, authors, topic links and source attribution. Main routes use edited introductory copy; complete source bodies remain in the library. The library's workshop listing describes a past event; live availability/payment must be checked with the source.

Three source pages have password-protected, unavailable bodies: **AI Ireland Membership Pack**, **2025 AI Awards Sponsorship pack** and **Presentations & Panels**. Their titles, protected status and links to the original are preserved; no private body text is published. A source export plus an agreed access-control model is required to migrate those bodies. Empty dynamic templates (including Cart and Blog) have explicit links to the original instead of invented functionality.

Imported scripts, inline styling, event handlers, tracking pixels and submission forms are removed. Original section IDs are prefixed and local anchor links updated. Third-party iframe/video embeds become explicit recording links (including normal YouTube/Spotify destinations); safe native audio retains controls with preload disabled. Source links explain where to find original interactive tools and forms. This is a content migration, not a recreation of WordPress plugins, shopping or subscription processing.

### Refreshing the snapshot

Run `pnpm content:sync`, then `pnpm build:ui` and the full gate. The sync script fetches all public collection pages, checks completeness and duplicate IDs, and records a timestamp/count/checksum manifest. The build validates checksums and Zod contracts before writing ignored static assets and a generated metadata index. `dist/public/archive-manifest.json` records every source and mirror path plus content/protection evidence. Normal builds never fetch WordPress. No guest assessment answers or identity data enter this pipeline.

## Verification

The earlier eleven-page release passed the complete quality gate (129 unit/integration tests and 40 browser tests). The full archive release also passed `pnpm check:all`; final counts and deployment evidence are recorded in [staging](../staging.md).

Browser checks visit all eleven curated pages on desktop/mobile, check image decoding, heading hierarchy, axe accessibility and horizontal overflow, then save screenshots. Additional archive checks cover all three indexes, a complete article, episode, original source page, workshop listing, search, pagination and category changes. Every imported record is inspected by an integration test for its title, original source link and absence of executable content. Unit tests cover URL sanitization, anchor preservation, bounded query contracts, protected labels, counts, CSP and unknown routes. Keyboard focus, mobile navigation, 320px layout, 200% CSS magnification and reduced motion are checked. These checks do not establish a human usability study or actual ChatGPT host behavior.

- [Desktop homepage](screenshots/website/desktop/website-home-viewport.png)
- [Full desktop page](screenshots/website/desktop/website-home.png)
- [Mobile homepage](screenshots/website/mobile/website-home-viewport.png)
- [Full mobile page](screenshots/website/mobile/website-home.png)
- [Workshop page](screenshots/website/desktop/website-workshops.png)
- [Contact page](screenshots/website/mobile/website-contact.png)
- [320px](screenshots/website/mobile/website-320-zoom-1.png)
- [200% magnification](screenshots/website/mobile/website-390-zoom-2.png)
- [Article archive](screenshots/website/desktop/archive-news-viewport.png)
- [Mobile episode](screenshots/website/mobile/archive-episode-viewport.png)
- [Complete source page](screenshots/website/desktop/archive-source-page.png)
