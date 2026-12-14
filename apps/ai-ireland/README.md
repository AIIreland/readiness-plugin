# AI Ireland

A ChatGPT-first generative AI readiness assessment for individuals and companies. Guests receive complete results and a practical 30-day plan. Completion automatically saves full answers and versioned results. Optional accounts link saved results to a signed-in identity.

## Run locally

Run these commands from the repository root with Node 24.4.1 or later in the Node 24 series. The workspace pins pnpm through Corepack.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm build:ui
pnpm db:migrate:local
pnpm --filter ai-ireland exec playwright install chromium
pnpm dev
```

Open http://127.0.0.1:8787/preview for the functional assessment preview and http://127.0.0.1:8787/ for the supporting website. The MCP endpoint is http://127.0.0.1:8787/mcp. Preview runs against the same backend assessment functions as MCP; the illustrated component saves automatically on completion, including for guests. Guest results remain until deletion and are protected by a private recovery key, stored as a hash on the backend. Back up the key in Privacy & my data to recover/export/delete results across chats or devices. Signing in alone never saves unfinished answers; choose Save after connecting to link the current result. Native/text-only flows retain explicit save requests.

`pnpm check:all` runs formatting, lint, types, architecture checks, negative policy fixtures, coverage, build, and desktop/mobile browser tests. CI uses the same command and also runs `pnpm test:e2e:webkit` for the embedded app in WebKit (`pnpm --filter ai-ireland exec playwright install webkit` installs that engine). If WebKit crashes before page creation on macOS, use the Linux CI WebKit gate for browser-engine evidence; do not skip the cases or treat Chromium as a substitute. The regular mobile project uses Chromium; neither project establishes native ChatGPT iOS compatibility. Coverage output is in `apps/ai-ireland/coverage/`; Playwright captures result screenshots and failure traces in `apps/ai-ireland/test-results/`.

## Website content

`pnpm build:ui` builds the embedded UI and the public website from checked-in compressed WordPress snapshots; builds do not require the source site. `/news`, `/podcasts` and `/library` provide searchable indexes. Source images and recordings in imported publications retain their original hosting. Original forms, bookings and checkout link to AIIreland.ie.

Run `pnpm content:sync` explicitly to refresh public posts, pages, workshop products and taxonomies from the WordPress API, then rebuild and run `pnpm check:all`. Refresh validates every collection before replacing the snapshot; failed installation restores the previous directory or reports its retained backup. Run refresh separately from builds. Snapshot counts and SHA-256 checksums are verified during the build. See [website scope, provenance and limitations](docs/design/website.md). This does not change AIIreland.ie DNS or publish password-protected contents.

## Implemented

- Six anchored questions per personal/company track, optional confidence and task input, four directional stages, provisional results for incomplete evidence, and deterministic recommendations.
- Accessible React UI using the MCP Apps SDK, original illustrated image buttons, native composer integration, host theme variables, optional host state recovery, answer editing, reassessment, and retry-safe saves.
- Bounded technical client context on UI requests, safe-area and input adaptation, capability-based compatibility, and optional coarse client metrics; detailed hints remain transient.
- Sixteen MCP tools with validated schemas, explicit annotations, structured and text results, and a separate render tool. App-only tools handle categorical usage events, private data downloads and typed account deletion.
- Optional, user-confirmed professional context from the conversation or host-available memory, with tailored questions, examples, clarification prompts and action plans. Guests can remove context and retain complete results; scoring still uses explicit answers only.
- Illustrated assessment by default, with native image-choice forms available on explicit request and signed, transient multi-round-trip progress; optional account preferences through native host settings; packaged setup and personalisation skills. Text tools remain available without custom UI.
- Cloudflare Worker, OAuth 2.1 provider, explicit browser-bound client consent, Auth0 identity handoff with PKCE/nonce verification, D1 ownership-scoped persistence, account history, versioned session invalidation and durable deletion cleanup.
- A minimal editorial public website with eleven curated pages and the complete public AIIreland.ie content snapshot: 524 posts, 114 pages and one workshop listing, including 246 identified podcast/series entries. Searchable archives, original article paths and full source-page mirrors share the same accessible design. Three protected page bodies remain unavailable and link to their protected originals.
- GDPR questions, a complete account JSON download, and permanent account deletion requiring the typed word `delete`, with durable Auth0 cleanup and honest recovery/security retention disclosures.
- Public privacy/terms/support pages, domain-verification route, plugin ZIP generator, required CI quality gate and submission runbook.

No OpenAI model API key is needed: the host handles conversation; the server calculates readiness using versioned rules.

## Staging

The guest assessment is deployed at [the staging preview](https://ai-ireland-staging.stevenkearney.workers.dev/preview). Connect ChatGPT to `https://ai-ireland-staging.stevenkearney.workers.dev/mcp` with No authentication to test guest tools. See [staging setup and verification](docs/staging.md) for connection instructions, deployment commands and remaining gates. Auth0 is configured for staging Google and email/password sign-in. Google sign-in through the website has been verified live; it currently uses development keys. Email/password, saved-account operations and actual ChatGPT account linking remain live test gates. The GDPR/data-controls code and migration 0004 are deployed; Auth0 Management API read:users/delete:users authorization is awaiting approval, so full sign-in-profile export/erasure is not yet enabled.

## Submission preparation

`pnpm package:plugin --origin https://aiireland.khimba.ai --publisher "Steven Kearney" --email support@khimba.ai --draft` builds the preparation ZIP using the owner-confirmed individual publisher and support/privacy contact. `pnpm check:submission --network` validates the local package and probes only public read-only endpoints; missing publisher/video details or closed ingress remain pending. See [current submission status](docs/submission/status.md), [the submission runbook](docs/submission.md), [walkthrough](docs/submission/walkthrough.md) and [reviewer-access worksheet](docs/submission/reviewer-access.md). Final publication is separate from local packaging.

## Production preparation

The local `wrangler.jsonc` uses **placeholder resource IDs**; `wrangler.staging.jsonc` configures the deployed test environment. `wrangler.production.jsonc` configures separate production resources, now live at [aiireland.khimba.ai](https://aiireland.khimba.ai). Guest save/export/deletion and the disposable account's real login, save/history, JSON export and permanent deletion passed live checks. Second-owner isolation and remaining authentication/host checks are still pending. See [production status and launch prerequisites](docs/production.md) for the provisioned resources, authentication setup, operational checks and domain cutover. Complete live authentication tests, actual ChatGPT/Codex host behavior, human usability, directory review, and production operations are separate launch gates; local test results do not establish them.

See [deployment and account setup](docs/deployment.md), [architecture and quality rules](docs/architecture.md), [OpenAI conformance evidence](docs/openai-conformance.md), and [submission cases](docs/submission.md).

The [independent AI UI/UX review](docs/design/ui-ux-review.md) includes design screenshots, resolved findings, and links to the original artwork and generation prompts.
