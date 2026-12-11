# Cloudflare staging

Current release: `c2748b53-6a72-4168-b6b1-d55963ecf85d` (21 October 2026).
See [submission status](submission/status.md) for current evidence and remaining
gates; dated sections below retain the deployment history.

On 21 October the owner promoted the shared EU-2 Auth0 tenant to Production.
The existing AI Ireland Staging client, database connection and Worker credentials
remain unchanged. A new production-only client and database connection were
created in the same tenant; this is not tenant isolation. See
[production authentication status](production.md) for the pending tenant-wide
Management API grant, outbound email and end-to-end identity tests.

## Production domain reservation — 19 October 2026

`aiireland.khimba.ai` is reserved for the isolated production environment in
[production.md](production.md). This supersedes the earlier plan to change
staging's origin. `wrangler.staging.jsonc` retains
`https://ai-ireland-staging.stevenkearney.workers.dev` for public/component origins.
The running staging Worker and its database have not been redeployed or migrated
for this preparation.

The custom domain was attached to staging during DNS onboarding, but staging's
origin check rejects requests there. Transfer the domain to the production Worker
only after its launch prerequisites pass. Keep staging results and recovery keys
on staging; they do not automatically transfer to the separate production database.

## Latest verified staging — architecture hardening, 17 October 2026

Version `9bba82c3-2bf7-4164-96ea-8d234d322f5e` deploys code commit `a82b0d6`, including the typed tool contracts, isolated package environments, assessment reducer/controller, modular Worker routes, serialized account cleanup and stricter lint/dependency policy gates.

[Linux CI run 39065531208](https://github.com/steven-khimba/aiwards/actions/runs/39065531208) passed `pnpm check:all`: 223 unit/integration tests, 66 Chromium cases and all lint, type, dependency, policy, coverage and build gates. Both embedded WebKit cases passed afterward without retries. Coverage is 99.80% lines, 97.05% branches, 99.04% functions and 98.18% statements; every per-file threshold passed.

Remote D1 had no unapplied migrations and zero pending cleanup jobs before deployment. Wrangler deployed the account-cleanup Durable Object binding/class migration and the five-minute scheduled trigger. Live health, privacy, terms and OAuth discovery returned HTTP 200. All 14 MCP tools were discoverable; only rendering tools linked component resources. Both guest questionnaires and evaluations passed without account persistence. The live preview and MCP resource exactly matched the local 1,322,905-byte bundle:

`ui://ai-ireland/assessment-582e1a08be78da0f46c1bc679046a9cb34403d1291ab1949260221b427817d00.html`

The previous hashed resource URL remained readable as a compatible alias. Two Chromium mobile embedded tests also passed against staging, covering illustrated choices, explicit answer recovery and in-place plan expansion. These simulate an MCP host; they are not actual ChatGPT iOS tests. The existing initial-load issue in the real ChatGPT host remains a separate pending check. No directory approval or production deployment is claimed.

## Previous verified staging — 17 October 2026

Version `3f60f9ad-a533-470d-8e31-9a717eaa2d95` deploys code commit `3318925`,
including the embedded JSON metadata repair, narrow-caption wrapping, the 508px
question-content minimum and production console stripping. `pnpm check:all`
passes 190 unit/integration tests and 64 Chromium browser cases; every per-file
coverage gate passes. Overall coverage is 99.66% lines, 97.58% branches, 98.67%
functions and 98.64% statements. Live preview and MCP resource content match the
built bundle, whose resource is
`ui://ai-ireland/assessment-553422724b8299c791ba9242e586544f6deffc4bc710a9e7c69d5ad866d5f236.html`.
The existing ChatGPT connection's Refresh tools completed after deployment.

[Linux CI run 39055439534](https://github.com/steven-khimba/aiwards/actions/runs/39055439534)
passed on commit `d5aca5e`: 190 unit/integration tests, 64 Chromium cases and both
WebKit embedded cases, with no retries reported. WebKit on Linux is not the native
ChatGPT iOS host. The later commit changes test measurement and documentation only;
the deployed production source is unchanged.

The actual desktop host test of the protocol repair completed all six questions
and produced a plan after Retry. The initial panel-load problem remains unresolved;
no native iOS pass or production deployment is claimed. Earlier versions below
are historical evidence.

## Confirmed embedded request repair — 17 October 2026

Staging version `25543699-4050-4c98-b353-ab8c011cf8de` fixes undefined nested
client dimensions in MCP request metadata. The actual ChatGPT bridge rejected
these values before tool dispatch. After Refresh tools, a fresh desktop ChatGPT
test successfully completed track selection, six synthetic answers and evaluation
to the illustrated action plan, without saving. The initial panel still needed
the host’s Retry; native iOS remains unverified. See the [diagnosis and evidence](debugging/ios-widget-loading.md#confirmed-question-load-defect-undefined-client-dimensions-17-october).

The deployed fix passed 190 unit/integration tests and 58 local Chromium browser
tests. Production widget bundles omit SDK console payload logging. Separate Linux
CI geometry and test-budget corrections are being verified; no remote pass is
claimed for the earlier runs.

## Loading recovery guidance — 17 October 2026

Staging version `16a64d07-57ec-40b3-a4f7-716ec80828b5` adds render-delivery guidance, a concrete browser fallback and invocation status that says “Assessment prepared.” The UI bundle and its SHA-256 resource are unchanged from the compact toolbar release. Live discovery and a guest welcome call verify the new description/status, two text blocks, unchanged structured view and working preview HTTP response. The existing ChatGPT connection's Refresh tools completed after deployment.

A [fresh desktop ChatGPT test](https://chatgpt.com/c/6ad3af68-0248-83eb-ae1b-47020aa1a004) still fails its first component load. When told the visible error, ChatGPT acknowledges that preparation did not establish display, suggests one Retry and offers the correct browser link and text questionnaire, without another render call. The [cropped recovery response](debugging/screenshots/chatgpt-loading-recovery-2026-10-17.png) verifies this one conversational recovery case, not a universal model guarantee or native UI fix. The host still labels the component “Opening Show AI Ireland screen” despite the server's invocation-status metadata; the displayed host label is not claimed changed.

`pnpm check:all` passes 189 unit/integration tests and 58 local Chromium browser tests with every per-file coverage gate intact. The initial remote CI run failed seven browser cases; it is not represented as passing. The actual ChatGPT first-load failure remains reproducible, Retry loads the welcome, and track selection has a separate question-loading failure. See the [loading investigation](debugging/ios-widget-loading.md) and [unsent support draft](debugging/chatgpt-loading-support.md). The deployed change does not claim to repair these host failures or establish native iOS compatibility.

Initially deployed on 2026-10-16 and updated on 2026-10-17 using `wrangler.staging.jsonc`. The local placeholder configuration remains in `wrangler.jsonc`.

- Website: https://ai-ireland-staging.stevenkearney.workers.dev/
- Preview: https://ai-ireland-staging.stevenkearney.workers.dev/preview
- MCP: https://ai-ireland-staging.stevenkearney.workers.dev/mcp
- Worker: `ai-ireland-staging`
- Latest verified staging version: `3f60f9ad-a533-470d-8e31-9a717eaa2d95`
- D1: `ai-ireland-staging`, jurisdiction `eu`, running in `EEUR`; migrations 0001–0003 applied.
- KV: `ai-ireland-staging-oauth`, used for authorization data.

The app has its own staging Worker origin, configured as both the public origin and the UI domain. Preview URLs are disabled. The five-minute deletion-cleanup trigger is deployed. Request observability and optional application analytics are disabled. EU jurisdiction applies to D1; it does not establish EU residency for all processing or KV.

## Staging identity configuration

Auth0 development tenant `dev-54lp7iowe62el7yt.eu.auth0.com` is configured in the EU region. Its dedicated `AI Ireland Staging` application is a Regular Web Application, with Client Secret (Post) authentication and the sole allowed callback `https://ai-ireland-staging.stevenkearney.workers.dev/auth/callback`. Google and the default email/password database connection are enabled. Google currently uses Auth0 development keys; replace these with Google OAuth credentials owned by the publisher before production or real-user traffic.

`AUTH0_CLIENT_SECRET` and a randomly generated `SESSION_SECRET` are Worker secrets, supplied during deployment. Temporary local credential files were removed after deployment. They are absent from the staging configuration and project sources. Website sign-in redirects to the account-consent page with a Secure, HttpOnly, SameSite=Lax transaction cookie. Declining the request returns an access-denied callback and does not establish a website session.

On 2026-10-16, Chrome completed website consent, Auth0 login, Google account selection and consent, upstream callback verification, downstream token exchange, and the redirect to the authenticated `/account` page. The page displayed My assessments and Sign out, with no saved assessments. A remote D1 count confirmed zero saved assessment records after sign-in. This verifies the Google website login path; it does not verify email/password login, saving, deletion, token expiry/revocation, multiple-account isolation or account linking in ChatGPT/Codex.

## Connect in ChatGPT

Following the [official OpenAI quickstart](https://developers.openai.com/plugins/quickstart) and [connection guide](https://developers.openai.com/plugins/deploy/connect-chatgpt), reviewed on 2026-10-16:

1. In ChatGPT on the web, open Plugins, select the plus button, then Add custom MCP server. Availability depends on account and workspace policies.
2. Name it AI Ireland Staging and enter the MCP URL above. Choose No authentication for this guest test.
3. Review the risk notice and create the plugin, then install it from your personal plugins.
4. Start a new Work chat, select `@AI Ireland Staging`, and ask: “Open the interactive assessment to help me assess my AI readiness.”
5. Exercise both tracks, answer editing, results and the 30-day plan. Check the UI and text results. Record actual host behavior separately from direct endpoint checks.

Refresh the connection and use a new conversation after changes to tools, authentication or UI resources.

## Verified deployment evidence

The full `pnpm check:all` gate passed before deployment. Direct checks against the deployed HTTPS endpoint confirmed:

- `/health`, `/preview` and OAuth protected-resource discovery return HTTP 200. Before identity setup, the unavailable-sign-in page returned HTTP 200; after setup, `/account/login` redirects to account consent.
- MCP initialization negotiates protocol `2025-11-25`; tool discovery returns twelve tools.
- Both tracks return questionnaires, evaluate synthetic answers to Building with three actions, and return matching prepared rendering data.
- The versioned MCP Apps resource returns bundled HTML, the expected MIME type and the real staging UI domain.
- Anonymous access to private assessment history returns an OAuth challenge.
- D1 contains zero saved assessments after these guest checks.
- Chrome renders the deployed starting screen with personal/company choices and account links.
- The live Google website login reaches the authenticated account page, and account connection alone leaves the saved-assessment count at zero.
- The shared-screen update passed the full quality gate (94 unit/integration tests and 22 browser tests), including light/dark desktop/mobile accessibility checks for questions, history, saved plans, action receipts and linked account pages. Screenshots were inspected locally. Direct checks on that update confirmed shared CSS on linked pages/consent HTML, retained consent frame protection, nine tools, one renderer and matching prepared data for seven screen variants. Anonymous history access returned an OAuth challenge; no assessments were saved or deleted by those checks.
- The subsequent illustrated interface passed the full quality gate (96 unit/integration tests and 24 browser tests). Image decoding and physical image-click activation, keyboard interaction, light/dark accessibility, 320px layout, 200% CSS magnification, track-change draft retention and accepted/rejected display-mode handling were checked. An independent AI UI/UX review closed its concrete navigation/display-state findings; [the review and screenshots](design/ui-ux-review.md) record the scope. Direct checks on that deployment confirmed that the preview and shared v3 MCP resource contain identical HTML and both optimized artworks match local bytes. Health returns HTTP 200. Image origin lists remain empty because the artwork is embedded. No account save/delete operation was performed. Actual ChatGPT/iOS rendering, image policy, fullscreen behavior and host tool selection remain unverified.

- The complete questionnaire redesign passed `AI_IRELAND_TEST_OUTPUT_DIR=/tmp/ai-ireland-questionnaire-test-results pnpm check:all`: 107 unit/integration tests and 28 browser tests, with all per-file coverage thresholds intact (99.47% lines overall). A dedicated browser output folder avoided trace-file collisions with the other active project chat. Browser checks cover both tracks' before/after confidence, all six illustrated questions, optional task entry and results in light/dark themes on desktop/mobile, plus 320px and 200% CSS magnification. The independent AI UI/UX reviewer closed the confidence-caption reflow and numbered-answer-badge findings. The deployed v4 MCP resource and preview have identical HTML; all eight embedded WebP artworks match local bytes (272,926 bytes before base64). Health returns HTTP 200, and twelve tools include exactly one UI renderer. This verification performed no account mutations. The app-owned widget has the illustrated design; native forms are styled by their host and require separate host validation.

These checks do not establish successful rendering inside ChatGPT or Codex. Additional authentication tests, account persistence flows, host usability, publisher/support details, directory submission and production operations remain pending. Guest results are complete and transient. No production launch or directory approval is claimed.

## Redeploy

Wrangler credentials are stored by Wrangler outside the project. Do not copy tokens into project files.

```sh
pnpm check:all
pnpm exec wrangler d1 migrations apply ai-ireland-staging --remote --config wrangler.staging.jsonc
pnpm exec wrangler deploy --config wrangler.staging.jsonc
```

Existing Worker secrets are retained during normal redeploys. For a new environment, configure Auth0 and Worker secrets using the deployment guide. Configure publisher information, a support contact and publisher-owned Google OAuth keys before public launch.

## Native forms and settings update — 2026-10-17

Worker version `de3c86fa-0ec7-4264-8f93-fad113527277` includes native forms and settings. Migration 0003 adds account preferences. The final `pnpm check:all` passed 107 unit/integration tests and 28 browser tests, with 99.47% lines, 97.48% branches, 98.21% statements and 98.06% functions overall; all per-file thresholds passed. Browser concurrency is bounded to two after reproducible trace-file cleanup failures with seven workers; all accessibility assertions and retained failure traces remain enabled.

Direct HTTPS checks confirmed twelve tools and the `openai/settings` capability, exactly one renderer with the v4 UI resource, and both complete native assessment tracks over MCP 2026-07-28 multi-round-trip requests. Each track completed nine explicit form responses with synthetic categorical answers, returned Building with three actions, and rendered the prepared result unchanged. Both public thumbnail routes returned WebP bytes identical to local assets. The v4 resource HTML matches the preview and retains empty embedded CSP lists. Older-protocol calls return the welcome fallback. Anonymous settings reads and updates return OAuth challenges. These are direct protocol tests, not actual ChatGPT form or settings rendering tests. No save, delete or authenticated preference update was invoked by the live checks. Aggregate database counts remained unchanged before and after: one existing saved assessment and zero preference records; no answer content was inspected.

The plugin ZIP generator includes the setup skill and onboarding manifest path; automated tests package it with fixture publisher details in a temporary folder. A distributable package still needs real publisher/support metadata. Actual packaged-plugin installation/onboarding, native settings OAuth and persistence in ChatGPT, desktop/iOS presentation and directory acceptance remain pending. Refresh the MCP connection and start a new conversation to discover the new tools; onboarding additionally requires installing the packaged plugin.

## Contextual assessment update — 2026-10-17

Worker version `c5a25b13-1253-49c4-bfb3-7616df991a82` serves the v5 shared UI and accepts optional confirmed professional context. The full quality gate passes 126 unit/integration tests and 32 browser tests, with 99.50% lines, 97.66% branches, 98.20% statements and 98.19% functions overall. Every per-file requirement passes, including the newly enforced 95% lines/branches floor for contracts containing privacy/input validation. Both plugin skills validate and are included by the ZIP generator.

Direct HTTPS tests completed personal and company assessments with synthetic confirmed coding context over native MRTR, compared results with the data tools and renderer, and checked unchanged answer anchors. Confirmed context survived stateless continuation. Turning off personalised examples removed context from signed continuation state and the completed assessment. Unsupported-host responses retained the summary in the welcome view for the illustrated fallback. The preview matches the local generated build exactly. A post-check aggregate D1 query returned one existing saved assessment and zero preference rows; the guest checks invoked no save/delete or preference mutation, and no stored answer content was read. The first aggregate query encountered a transient Cloudflare authorization error; a sequential retry succeeded.

The embedded browser fixture explicitly declares UTF-8 so team-size bands are preserved in delivered JSON. Desktop/mobile light/dark checks verify contextual examples, optional clarification, escaped markup, review/removal and continuation at question three with two explicit answers. Screenshots were visually inspected locally. These are simulated-host checks, not proof that ChatGPT used memory. Actual memory-enabled/disabled ChatGPT conversations, minimal-summary confirmation before transmission, correction/staleness behavior, native iOS presentation and packaged-skill discovery remain live host gates. The server cannot read the ChatGPT memory store and does not request raw memories or broad profile exports. Refresh the connection and start a new conversation to discover the updated tool schemas/instructions; packaged skills additionally require plugin installation.

## Component animation update — 2026-10-17

Worker version `9eda0582-1f6f-4fc8-8b58-779b69541526` serves the v6 shared UI with finite CSS entrances, artwork motion, progress growth, selection feedback and staggered action cards. Reduced-motion preferences disable animation and transitions; hover motion requires a fine pointer. Questionnaire remounting follows track/step changes and preserves parent-owned answer and task drafts. Native forms retain host-owned styling.

The full `pnpm check:all` gate passes 126 unit/integration tests and 34 desktop/mobile browser tests, including motion preference changes, focus, retained answers/task text and overflow checks. Overall coverage remains 99.50% lines, 97.66% branches, 98.20% statements and 98.19% functions; all per-file thresholds pass. The mobile result screenshot was visually inspected locally.

Direct HTTPS checks confirm the deployed preview exactly matches the generated build and the v6 MCP resource, the twelve-tool listing links the resource only from `render_assessment`, and embedded CSP allowlists remain empty. The live HTML contains the new keyframes and reduced-motion override. These checks invoked no account or assessment mutations. Actual animation and host preference propagation in ChatGPT desktop/iOS remain pending. Refresh the MCP connection and start a fresh assessment to discover the versioned resource.

## Illustrated default update — 2026-10-17

Worker version `a46ef981-92a8-44be-a27c-145c4ce2f81e` makes illustrated presentation the default for `assess_readiness`, including on native-form-capable hosts. Its ready welcome view is passed to the sole renderer; explicit `presentation: native` retains host-owned forms. Existing verified native continuations still work when their clients omit the new argument. Server instructions and packaged skills specify the default and how to render explicit conversational answers without restarting. The v7 component resumes partial answers at the first unanswered question even without personalisation.

The full quality gate passes 127 unit/integration tests and 36 browser tests. Overall coverage remains 99.50% lines, 97.66% branches, 98.20% statements and 98.19% functions, with every per-file threshold met. New desktop/mobile simulated-host checks use real local MCP start/render responses and verify chooser/question image decoding, question-two resumption and the retained first answer. Packaging tests retain the updated skills.

Direct HTTPS checks confirm the default returns a ready illustrated welcome, retaining confirmed context, on both capable and older clients. The returned view passes unchanged through `render_assessment`. An explicit native start opens a form, accepts a signed continuation without the presentation argument and cancels to a valid partial view. The twelve-tool listing advertises illustrated as the default and links only the renderer to v7; its resource HTML exactly matches the deployed preview and generated build, with empty embedded CSP lists. These checks invoke no saves, deletes or settings mutations. Actual ChatGPT/iOS tool routing after connection refresh and installed-skill behavior remain live host checks. Refresh the AI Ireland connection and start a fresh assessment to pick up the new default; existing native sessions remain resumable.

## Actual ChatGPT desktop check — 2026-10-17

The AI Ireland tools exposed to the development conversation still showed the older eight-tool catalog and older descriptions/output schema, while direct staging discovery showed twelve tools and the v7 resource. A shared iPhone conversation matched the reported assessment, but its public share page could not display its response UI or expose detailed tool calls. This does not establish which metadata version that iPhone session used.

A Google sign-in in Chrome opened an existing development connection named `AIIreland`. Its settings showed the staging MCP URL. Selecting **Refresh tools** completed, and ChatGPT displayed the native assessment preference fields. A fresh chat launched from that plugin then invoked **Show AI Ireland screen** with the illustrated welcome view. The initial component open reported **Couldn’t display AIIreland**; **Try again** loaded the component successfully. No cause for that first failure was established. Component-specific console errors were absent from the available console output. A short metadata-only Worker tail observed HTTP 200 MCP requests without runtime exceptions; headers, query strings, bodies and application log messages were not emitted or saved.

The actual ChatGPT desktop viewer visibly displayed both original chooser illustrations. Selecting the personal track, skipping optional confidence and skipping question one kept navigation inside the same component. Question two displayed its notebook artwork, progress segments and answer controls. Those controls changed the app in place instead of creating a new user message. No assessment save, deletion or preference mutation was requested. The test conversation remains available in the signed-in browser. This verifies desktop rendering and this navigation path after refresh; it does not verify iOS, all screens or stable first-open behavior.

The user subsequently identified their iPhone account. After the user completed authentication, the Chrome profile menu confirmed that account was active. Its separate connection, named `AI Ireland`, also pointed to the staging MCP URL. **Refresh tools** completed and the native preference fields appeared. A fresh chat launched through **Try in chat** invoked **Show AI Ireland screen**. Its initial component load also failed; **Try again** loaded both illustrated chooser cards. Skipping optional confidence and question one then showed question two's notebook illustration and controls inside the same component. No assessment save, deletion or preference update was requested. This reconciles the account/connection mismatch and verifies the desktop path on the account the user uses on iPhone. Direct iOS verification and the cause of both first-load failures remain pending.

## iOS compatibility investigation — 2026-10-17

The user subsequently supplied iOS screenshots with empty grey app areas and separate conversational question forms. Opening their matching conversation in Chrome showed failed component loads and the older invocation title **Show readiness assessment**. The refreshed desktop test used **Show AI Ireland screen**. This demonstrates older tool presentation metadata in the reported conversation, but does not reveal its cached resource URI or establish the underlying iOS failure.

The v8 update adds the documented ChatGPT output-template, domain, border and CSP aliases alongside standard MCP Apps metadata. Both CSP representations retain empty allowlists. A widget description discourages duplicate forms and cautions against claiming successful loading from tool success. The unversioned assessment address and v1–v7 now remain readable aliases for the current component, preserving the requested URI in each response. New descriptors reference v8 only. The standard bridge and full guest results remain intact.

The complete quality gate passed 139 unit/integration tests and 40 browser tests. Overall coverage is 99.59% lines, 97.60% branches, 98.40% statements and 98.34% functions, with all per-file floors met. Tests check every retained resource address and equivalent standard/ChatGPT metadata. The required gate also uncovered a dangling website alias reference and missing navigation coverage; the reference was removed after the website stopped exporting aliases, and a focused parent-section/root-path navigation test was added. These local checks do not establish an iOS fix. Deployment and post-deployment host evidence are recorded below when available.

Staging version `480cdea5-79d4-47ae-bc45-94699b3f5be4` deployed successfully. Direct HTTPS checks read all nine resource addresses and confirmed the same generated/preview HTML, requested URI, MCP Apps MIME type and matching standard/ChatGPT metadata. The twelve-tool catalog links v8 only from the renderer; a guest start still returns the illustrated welcome and passes unchanged through rendering. No save, deletion or preference mutation was invoked. The user's identified connection completed **Refresh tools** after deployment. Direct iOS loading remains unverified.

A fresh post-refresh desktop ChatGPT conversation invoked **Show AI Ireland screen** but still reported **Couldn’t display AI Ireland** on first open. **Try again** displayed both illustrated chooser cards. The surrounding model response also reported **This response couldn’t load**. Available warning/error logs contained Statsig cache/network failures, with no component-specific cause established. This reproduces initial-load failure with current metadata, so stale metadata cannot explain all observed failures. Compatibility aliases did not resolve that desktop first-open symptom. The test tab was retained. No assessment save, deletion or preference update was requested. The next external-host investigation needs the iOS app version and host-side loading diagnostics; user screenshots and desktop retries do not establish the cause.

## Complete public website — 2026-10-17

Worker version `c6f5bed3-108b-4485-ac6c-d3da52d95ba6` serves eleven curated editorial pages and the complete public WordPress snapshot: 524 posts, 114 page entries and one workshop listing (639 records), with 246 identified podcast/series entries, 44 categories, 1,291 tags and 549 featured-image records. `/news`, `/podcasts` and `/library` provide search, taxonomy filters and pagination. All records have original paths and ID mirrors; curated routes overlay matching original pages, whose full source bodies remain in the library. Source media/recordings and interactive services retain their existing hosting. WordPress uploads use the existing image CDN after a direct-origin mobile image failure was reproduced and the CDN alternative decoded successfully on mobile.

The complete `AI_IRELAND_TEST_OUTPUT_DIR=/tmp/ai-ireland-full-site-release-final pnpm check:all` passed **141 unit/integration tests and 44 browser tests**, strict types, zero-warning typed lint, formatting, dependency boundaries and production builds. Overall coverage was 99.59% lines, 97.56% branches, 98.43% statements and 98.35% functions. Every per-file floor passed. Integration tests inspect every generated record; browser checks cover all main pages, archives, complete publications, category/search/pagination navigation, accessibility, mobile, keyboard, 320px and 200% CSS magnification. [Design scope, provenance and screenshots](design/website.md) distinguish the website from the embedded app.

Three source page bodies remain password protected and unavailable: AI Ireland Membership Pack, 2025 AI Awards Sponsorship pack and Presentations & Panels. Their protected notices and original links are retained. Private bodies require a source export and access controls before migration. Bookings, newsletter forms and checkout remain on their original service; no transaction or submission backend is recreated. This staging update does not change AIIreland.ie DNS or establish a production launch.

Post-deployment public-content checks compared **all 639 live ID-mirror bodies byte for byte** with the generated HTML and verified every original path returned HTTP 200. Eleven curated pages and six archive/filter routes also matched localhost. The deployed mobile episode image decoded at 1,920px with no horizontal overflow. The shared assessment preview comparison subsequently detected a different HTML document: the separate active chat **Plan AI-Awareness Intelligent UI** was testing minimal/instrumented assessment builds and deploying to the same Worker. That temporary build and its additional WebKit work were preserved. The full gate above applies to this website release before those concurrent diagnostic edits; it does not certify that investigation’s temporary builds or in-progress script edits. No assessment save, deletion or preference mutation was performed by the website checks. The website content checks passed; assessment host reliability remains owned by that separate investigation.

[Public website live-check summary](design/website-live-verification.json) records the completed content checks separately from the concurrent assessment comparison.

## Loading investigation restoration — 17 October 2026

Staging was restored to the full illustrated v8 component after temporary SDK-only and dependency-free loading probes. Current verified Worker version: `4ed9d285-fc2d-4e5c-a009-0f9e8c65c691`. New assessment instructions now open the welcome component directly, with data tools called inside the mounted app after track selection. Dedicated-origin metadata, compatibility aliases and all nine current/retained UI resource addresses remain intact. No diagnostic build is left in the Worker source or build script.

The final `pnpm check:all` passes 141 unit/integration tests and 44 browser tests. Coverage is 99.59% lines, 97.56% branches, 98.43% statements and 98.35% functions, with existing per-file gates intact. Direct HTTPS checks verify twelve tools, renderer-only UI links, nine readable matching HTML resources and a preview matching the generated component. The legacy `assess_readiness` welcome path still works.

See the [loading investigation](debugging/ios-widget-loading.md) for the 20.01-second stalled host sandbox navigation, controlled probes and remaining iOS limitations. The separate WebKit checks cannot run locally because the downloaded engine crashes before page creation; they are configured as an additional CI step. A successful deployment and contract checks do not establish reliable first loading inside ChatGPT.

## Mobile inline refinement — 17 October 2026

Worker version `4d268c49-aa4c-490c-b2d8-cc425ea827b5` is deployed at 100% (Cloudflare deployment timestamp 11:43:38 UTC). Track selection and incoming unfinished assessments no longer request fullscreen automatically. Mobile choices use compact illustrated rows, embedded questions avoid nested borders, and confidence copy explains immediate advancement. Explicit complete-plan expansion remains available.

The final `pnpm check:all` passed 141 unit/integration tests and 44 browser tests. All per-file coverage thresholds passed; totals are 99.59% lines, 97.55% branches, 98.51% statements and 98.75% functions. Post-deployment HTTPS checks verify twelve tools, all nine current/retained resource addresses, equivalent metadata and HTML matching the generated build and preview. No account mutation was performed.

User screenshots now confirm native iOS illustrations on the welcome and confidence screens of the previous build. The changed inline behavior still needs a fresh iOS session check; the app cannot control the host conversation sheet if the user or host chooses fullscreen. See the [mobile UI review](design/ui-ux-review.md).

## Client context forwarding — 17 October 2026

Worker version `b388bcc8-00ba-49f7-aa22-5384fe474c33` deploys the validated client-context side channel and shared compatibility policy. The component build marker is `2026-10-17-client-context-1`. All twelve tools use the same typed registration helper; only the renderer links a UI resource. UI requests send technical context in MCP metadata, while standalone preview requests use a bounded header. The privacy page describes transient technical context and optional coarse metrics. `METRICS` is not configured in the staging Wrangler file, so this release does not enable durable client analytics.

The final full quality gate passes 150 unit/integration and 44 browser tests, with all per-file thresholds intact (99.62% lines, 97.71% branches, 98.60% statements, 98.82% functions overall). A concurrent build briefly removed static website files during an earlier run; rebuilding and rerunning the complete gate passed. The embedded desktop/mobile checks verify custom metadata forwarding through the SDK and application of the returned policy.

Post-deployment HTTPS checks confirm a synthetic mobile request receives compact/touch/reduced-motion policy, missing hints retain usable tools, a private list request retains its OAuth challenge, and a supplied private field is absent from responses. The preview includes the build marker and matches the generated HTML; all nine current/retained resource addresses and twelve tools pass the existing live contract check. No account mutation was performed. Synthetic requests do not establish which hints the real ChatGPT iOS app supplies or whether that host forwards custom UI metadata; those remain live host checks.

## Official website logos — 2026-10-17

Website release `5ca7c6cb-ead4-4f66-bd63-9e7b17510f1e` replaces the invented text wordmark with the official AI Ireland circuit-board logo in the header and footer of all curated pages, archive indexes and all 639 imported publication mirrors. The same asset supplies the browser icon. The Awards page uses the official AI Awards wordmark. Both source images retain their original colours, proportions, transparency and bytes and are served as shared local `/brand/` assets. Website image policies allow those same-origin files; embedded assessment resource policies were not changed by this logo update. [Asset provenance](design/website.md#official-brand-assets) records the official source URLs.

`AI_IRELAND_TEST_OUTPUT_DIR=/tmp/ai-ireland-official-logos-release pnpm check:all` passed **150 unit/integration tests and 44 desktop/mobile browser tests**. Coverage was 99.62% lines, 97.71% branches, 98.60% statements and 98.82% functions, with every per-file floor met. Existing browser checks verify all curated page images decode, accessibility and responsive layout, including 320px and 200% CSS magnification. A build inspection confirmed all 639 publication mirrors contain both official home-link logos and the browser icon, and both emitted brand assets exactly match the retained source bytes. Desktop/mobile screenshots of the header, footer and Awards page were visually inspected.

Direct post-deployment HTTPS checks matched all eleven curated pages, three archive indexes and two publication mirrors to the local build. Both live logo assets had the expected MIME types and matched the retained source bytes. Desktop and mobile browsers decoded the header/footer logos, Awards logo and publication branding with no horizontal overflow. The browser icon uses the same local AI Ireland PNG. These checks performed no account mutation. [Live desktop screenshot](design/screenshots/website/desktop/official-logos-live-home.png) and [live mobile screenshot](design/screenshots/website/mobile/official-logos-live-home.png) record the deployed appearance.

## Automatic UI cache keys — 17 October 2026

Worker version `1151dda4-90c2-4273-ba2b-cf6af6e13c6b` deploys automatic content-addressed component resources. The verified current URI is `ui://ai-ireland/assessment-174e26623c9b58b33e128146a23ed2b40fe88fe805c4326bfa63fc98d3e91abb.html`. It hashes the complete generated HTML, so subsequent UI changes automatically produce a different key. Unversioned and v1–v8 aliases remain readable. This corrects the earlier deployment omission where changed HTML reused v8 and the user's iOS screenshots continued to show its older strings/layout. The user reports ChatGPT iOS version 1.2026.272.

The full gate passes 151 unit/integration and 44 browser tests with all per-file coverage floors intact. Live HTTPS checks verify the hash matches the generated bundle, renderer-only standard/compatibility UI links, all ten current/retained addresses and preview equivalence. The existing component UI still includes client context and explicit complete-plan expansion. No account save, deletion or preference update was invoked. The Optifly ChatGPT connection’s Refresh tools action was run after deployment; a fresh host test and native iOS adoption remain separate evidence.

Fresh desktop host evidence after the refresh: [Open AI Assessment](https://chatgpt.com/c/6ad36b85-3174-83ed-ab44-be6943ac403a) rendered the current welcome and confidence screen after one **Try again**. The confidence title is “How confident do you feel using AI?” and helper begins “Tap a number to continue.” Track selection did not request a new display mode. DOM inspection found the returned compatibility policy applied (`input=pointer`, `layout=regular`, `lang=en-US`), establishing custom UI metadata forwarding for this desktop path. The first sandbox load still failed, and the surrounding model response also reported a load error; initial-load reliability remains unresolved. No confidence/assessment answers or account changes were submitted. This conversation is on the verified Optifly account and is left open as a fresh resource test; native iOS adoption remains pending.

## Shared design tokens and stable steps — 2026-10-17

Staging version `026544b3-72c7-45e6-8183-4341b50d1f5d` deploys shared palette, typography, spacing, radii and control-size tokens from `apps/shared/design-tokens.css` into the app, account pages and website. Standard assessment steps reserve the same content height, heading/help space and answer targets, with navigation in a consistent position. Minimum sizes allow longer content and magnified text to grow. Confidence and task steps retain the shared progress area. Embedded heading focus preserves parent scroll position, and question frames/artwork no longer replay entrance movement on each answer.

`pnpm check:all` passed 151 unit/integration tests and 46 browser tests, with all per-file coverage thresholds intact. Browser evidence includes both tracks' frame/heading/navigation dimensions, sandboxed embedded transitions without parent scrolling, light/dark accessibility, 320px reflow and 200% magnification. Local mobile screenshots were inspected. HTTPS checks confirmed that the deployed preview and content-addressed MCP resource exactly match the tested bundle and that shared tokens reach the website. Actual ChatGPT iOS transitions remain a host check; these browser tests do not establish native iOS behavior. Refresh the ChatGPT connection and open a new assessment to receive the new resource address.

## Screen-by-screen design refinement — 2026-10-17

Staging version `98d72591-bb58-424c-ae8a-a820d3237425` simplifies the illustrated app and linked account pages. Questions lead with one heading; hints, examples and methodology are available on request. Repeated labels, card descriptions, week numbers, technical JSON and the end-of-plan usefulness survey are removed from the main flow. The result summary prioritises opening the complete plan. Saving remains explicit and optional, and account/deletion consequences remain visible. Standard steps use shared minimum dimensions and preserve embedded scroll position.

The full `pnpm check:all` passed 153 unit/integration tests and 46 browser tests. Every per-file coverage threshold passed. The implementing assistant inspected both themes, every personal step, all six company questions, results, histories, saved records, receipts and linked pages; [the screen review and screenshots](design/ui-ux-review.md#screen-by-screen-refinement--17-october-2026) record the scope and limitations. Direct HTTPS checks confirmed that the deployed preview and current content-addressed MCP resource match the tested generated HTML. No account mutation was used in these live checks. Native ChatGPT iOS verification remains pending; refresh the custom connection and open a new assessment for the new resource.

## Immediate question flow and restrained transitions — 2026-10-17

Staging version `db630155-1871-49f9-b246-5e8d7cf6069d` advances local answers and confidence choices without awaiting host state acknowledgement or flashing a network busy message. Model-context updates are serialized and unsent intermediate snapshots coalesce to the latest complete state. A slow or rejected host update cannot block local progress. Actual questionnaire retrieval, result evaluation and explicit saves still await their server calls.

Only the question content moves: a full-opacity 6px horizontal entrance over 180ms, reversed on Back. The shared frame, progress and navigation stay in place; progress colours transition without scaling. Reduced-motion settings disable these transitions, including when changed during the assessment.

The full `pnpm check:all` passed 157 unit/integration tests and 48 browser tests, including required per-file coverage. New evidence covers completing the full wizard with host context acknowledgements held, then receiving the final explicit answers and result in order; queued update failures, back/edit retention and reduced motion are also checked. Direct HTTPS checks confirmed that the deployed preview and current MCP resource exactly match the tested generated bundle. A browser check against the deployed preview verified forward/back direction, the 180ms full-opacity transition, retained answers and disabled animation under reduced motion. These checks used synthetic guest answers and no account mutations. Native ChatGPT iOS timing remains a host check. Refresh the custom connection and open a new assessment to load this resource.

## Official welcome logo — 17 October 2026

Staging version `7244a89d-a313-4bb8-a6ae-ba44a825a2df` adds the official AI Ireland logo to the welcome screen beside the time estimate. The unchanged logo is embedded as a PNG data URL, preserves its aspect ratio and needs no external image request. The content-addressed resource is `ui://ai-ireland/assessment-e986aef85d923aecc77f745a961207398a05c31b4967f38aac3f5bd09d2191e9.html`.

The full `pnpm check:all` passed 157 unit/integration and 48 browser tests with all per-file coverage floors intact. Tests verify logo decoding within the restrictive embedded image CSP and both themes, along with existing narrow-screen and magnification checks. Live HTTPS checks confirmed preview/MCP resource equivalence with the tested bundle. A browser against the deployed preview decoded the logo in light and dark 390px layouts at its intended 64px width; [light](design/screenshots/branding/welcome-live-light.png) and [dark](design/screenshots/branding/welcome-live-dark.png) screenshots record these checks. No account mutation was performed. Native ChatGPT iOS adoption remains a host check; refresh the custom connection and open a new assessment to receive the new resource.

## Quiet result summary and ghost controls — 17 October 2026

Staging version `5a980f9c-9ca0-459c-9e06-29667c9eeda3` removes redundant result labels and confidence instructions, moves methodology into an explicit disclosure, and replaces compact plan cards and their repeated captions with numbered rows. Assessment body and secondary text use a 16px minimum. Back, Home, Edit, collapse and Help use shared outline icons; choices, saving and privacy retain explicit text. The complete plan retains week/time detail, and provisional/company limitations stay visible.

`pnpm check:all` passed 157 unit/integration and 48 browser tests with all per-file floors intact. Browser checks include keyboard operation and minimum 44px targets for ghost controls, result explanation disclosure, both themes, narrow/magnified layouts, retained answers and stable step geometry. Live HTTPS checks matched preview and MCP resource HTML to the tested generated bundle. The new resource is `ui://ai-ireland/assessment-03210fdd28728c50b901f43d7108829da34275510eb085dd19fb5efeca29942c.html`. The [design review](design/ui-ux-review.md#quieter-text-and-ghost-controls--17-october-2026) records screenshots and scope. These checks use synthetic guest state and do not establish native ChatGPT iOS adoption or alter saved account data. Refresh the custom connection and open a new assessment for the new component resource.

## Privacy and account data controls — 17 October 2026

Worker version `7e3981fc-be17-4ab8-b452-eda3172c7317` deploys GDPR answers, the shared privacy/data screen, private JSON export and typed `delete` account confirmation. Its resource is `ui://ai-ireland/assessment-9fcad0fc23986db3c64c05ac8957de3b87083de0fa87a829d07fbffe6aaa5d39.html`. Migration 0004 is applied locally and remotely. It adds an explicit identity-erasure flag for new deletion requests; legacy cleanup jobs retain their original scope. The existing five-minute cleanup trigger remains deployed.

The final `pnpm check:all` passed 179 unit/integration and 52 browser tests. Every per-file threshold passed; aggregate coverage is 99.66% lines, 97.88% branches, 98.63% functions and 98.68% statements. The new privacy UI, identity adapter and application use cases each have 100% coverage in all four metrics. Tests cover 105 saved records, cross-owner isolation, missing export scope, racing deletion, typed confirmation, private file delivery, cancellation, invalidated sessions, provider retry and legacy intent. Synthetic light/dark [desktop](design/screenshots/privacy/desktop-light.png) and [mobile](design/screenshots/privacy/mobile-light.png) screenshots were inspected, including the enabled confirmation button; the host fixture follows standard size notifications so the full screen is captured. These are simulated host tests, not native iOS verification.

Live HTTPS checks confirm all fourteen tools, renderer-only UI links, app-only export/deletion metadata, the new account:export permission in OAuth discovery, source-backed GDPR answers, prepared privacy rendering, exact preview/resource equivalence and a scoped challenge for unauthenticated export. No real account was exported or deleted. The existing Optifly ChatGPT connection’s Refresh tools action was run after deployment; native host adoption and file delivery remain live checks.

**Configuration still pending:** Auth0’s AI Ireland Staging client showed 0/272 Management API client permissions. Permission to grant only read:users and delete:users has been requested but not received or applied. Therefore full sign-in-profile export and erasure are not yet live-verified or enabled. Export fails visibly if the identity service cannot authorize it; accepted account deletion removes live saved records and invalidates sessions, then remains pending until identity cleanup can complete. Existing website sessions must sign in again to grant account:export; existing assessment-read connections do not gain profile access automatically. A production privacy/support contact and provider retention review remain launch gates. Minimal security markers and recovery copies are disclosed; no immediate erasure of every provider log or ChatGPT/Google/GitHub account is claimed.

## Inline-only plan expansion — 17 October 2026

Worker version `e6142b92-f2dc-4581-b486-659165dfb008` removes app-triggered fullscreen transitions. Both new and saved complete plans expand and collapse inside the same component using local state. The bridge no longer exposes display-mode requests/subscriptions, and both MCP Apps initialization and ChatGPT resource metadata declare only `inline`. The new resource is `ui://ai-ireland/assessment-82c3102336b1ad2841d26448dc54dfc40f5a7ca1880e57daccf69fed8acf23ac.html`.

`pnpm check:all` passed 179 unit/integration and 52 browser tests with every per-file coverage floor intact. Tests verify inline-only declarations and new/saved plan expansion without a host display request. Live HTTPS checks confirmed the declared modes and exact preview/resource equivalence with the tested generated HTML. Refresh tools completed on the existing Optifly ChatGPT connection. Existing mounted cards retain their old JavaScript; close the older fullscreen view and open a fresh assessment. Native ChatGPT iOS confirmation remains a host check. No account export, deletion or assessment save was used in these checks.

Actual ChatGPT desktop follow-up on the verified Optifly account: the fresh welcome initially failed to load, then loaded after Try again. Selecting the personal track showed the app's recoverable tool-call error; the cause was not established in this run. To isolate presentation, a second render used a synthetic personal result prepared through the public questionnaire/evaluation endpoints. That card also required one load retry. Opening its complete plan added details inside the same inline component; Back to summary removed them without fullscreen or a host conversation sheet. [Expanded](design/screenshots/inline-plan/chatgpt-expanded.png) and [collapsed](design/screenshots/inline-plan/chatgpt-summary.png) screenshots record the actual desktop result. The [test conversation](https://chatgpt.com/c/6ad38ae0-f694-83ed-8a83-0b99d4177663) is explicitly labelled synthetic and contains no account save/export/deletion. The host displayed its existing “CSP off” developer indicator; no host security settings were changed, and this check does not establish host CSP enforcement. Restrictive-CSP coverage comes from the automated sandbox tests. Initial loading and the guest tool-call error remain separate unresolved host checks, alongside native iOS confirmation.

## Component review fixes and second design pass — 17 October 2026

Staging version `116abae9-6f05-493b-a95f-1207aff2688f` implements all nine app recommendations in the [component review](design/component-review-2026-10-17.md#implementation-and-second-review). It supersedes the intermediate `9b0d923a-6add-4d69-a2a2-066eab098afc` deployment from the same implementation session. The current resource is `ui://ai-ireland/assessment-bf0067047aff329891fac6d05bbda7a770a192b8e36f551030de5b47e4b8fed4.html`.

Plans retain focus on a stable labelled top control and use shallow named action disclosures; privacy restores its originating record/history; validated scoped preferences apply to the illustrated flow; optional steps use their actual content height. Stage interpretations, action chevrons, local pending/error feedback, explicit account-connection recovery, capability-aware downloads and plain receipts complete the interaction changes. Embedded welcome relies on host identity; standalone/site branding remains. Guest answers remain transient and account connection does not save anything.

The final `pnpm check:all` passed 187 unit/integration tests and 58 browser tests. Every per-file threshold remains intact; totals are 99.66% lines, 97.52% branches, 98.66% functions and 98.63% statements. Fresh simulated-host light/dark screenshots were visually reviewed, including all twelve scored-question screens. The second visual pass corrected disclosure-marker alignment and folded the foundations list into a disclosure. In the 390px synthetic probe, full-result height fell from about 2,171px to 1,640px, the return control moved near the top and keyboard focus remained on the button.

Post-deployment HTTPS checks matched both the live preview and MCP resource to the tested generated bundle. Guest welcome/default private preferences, fourteen tools, renderer-only resource links and inline-only modes were checked. The existing Optifly ChatGPT connection completed Refresh tools after the final deployment. A settings-page reload in actual ChatGPT showed the new preference descriptions; no preference value or account permission was changed. Existing mounted cards retain their old bundle: open a new assessment to use the new resource.

This is staging deployment evidence, not public publication or production approval. The current development connection still has a generic host plugin icon. Native ChatGPT iOS completion, actual-host account connection/download recovery and the previously observed host initial-loading/tool-call failures remain separate live checks. No real assessment was saved and no account data was exported or deleted for this work.

## Compact ghost-icon toolbar — 17 October 2026

Staging version `da5404bf-b039-4985-b638-424f4845b27d` replaces separate Help, navigation and Privacy rows with AssessmentToolbar. Back/Home, Help, Skip and Privacy share a single row of accessible outline icons. Result Edit/Home reuse that toolbar. Uncertainty remains a quiet text answer. Help expands inline and resets with each question. Embedded outer section margins are removed, and the scored-question minimum content size drops from 560px to 500px while retaining growth for long text. The updated resource is `ui://ai-ireland/assessment-c6447bb9fc3209447df7d7b26baef4fe19bf43f2797bb2f1e9d5fe9c771d140b.html`.

`pnpm check:all` passed 188 unit/integration and 58 browser tests, including a new toolbar behavior regression and bounds on its height/gap. Coverage is 99.66% lines, 97.58% branches, 98.67% functions and 98.63% statements; every per-file floor is intact. Existing theme, 320px/200% zoom, stable-question geometry, keyboard, privacy-return and inline-only checks pass. Final formatting checks pass.

The deployed preview and MCP resource exactly match the tested generated HTML. Fresh simulated-host browser captures using staging HTML verify the [light](design/screenshots/compact-toolbar/live-question-light.png) and [dark](design/screenshots/compact-toolbar/live-question-dark.png) utility row. The 390px question card is 652px tall compared with 865px in the earlier review. These captures are browser previews, not a new native iOS recording. The existing Optifly ChatGPT connection completed Refresh tools. Open a fresh assessment; mounted cards retain their previous JavaScript. No account preference, saved assessment, scope or host security setting was changed.

## Automatic completion saves and private guest recovery — 17 October 2026

Staging version `e058c043-a936-490e-a6ee-0300dc1125a8` serves 100% of staging traffic from tested code commit `5ec7d39691d4cda2597b75d328ca3975d54cf944`. Remote migration `0005_guest_assessments.sql` is applied. The current component resource is `ui://ai-ireland/assessment-0b516aa170d052e8bc36fff6627fe5672550499e1b5e5eccc9cd7f6e99aae13f.html`.

Completing the illustrated wizard saves full answers and the plan automatically, with a visible completion notice. Guest records remain until the user deletes them, as explicitly requested; this supersedes earlier transient-guest descriptions above. A random private recovery key controls guest export and deletion, and only its hash is stored in the database. The key is not a verified person identifier. Account connection alone does not persist unfinished answers; explicitly saving the current guest result after connection links that snapshot. Native/text-only assessment flows still require an explicit save request. Privacy controls support recovery-key backup/restore and typed deletion. Tombstones prevent delayed writes from restoring deleted guest records.

[CI run 39070139253](https://github.com/steven-khimba/aiwards/actions/runs/39070139253) passed the complete `pnpm check:all`: 236 unit/integration tests, all strict lint/type/architecture/policy/build gates and 68 Chromium browser tests. Both additional Linux WebKit checks passed. Aggregate coverage is 99.64% lines, 97.17% branches, 98.94% functions and 98.21% statements, with every per-file threshold intact. The preceding run caught a mobile completion-notice height regression; concise copy fixed it without weakening the geometry assertion.

Live HTTPS checks matched the deployed preview and MCP resource exactly to the tested generated HTML, including compatibility for an older resource URI. Sixteen tools, renderer-only UI links, public health/privacy/OAuth endpoints and both questionnaire tracks passed. Synthetic live REST and MCP checks verified guest save/retry identity, wrong-key isolation, component-private export, typed deletion and rejection of delayed saves after deletion. Three mobile-sized browser checks against staging passed, including full guest completion, reload, recovery and deletion, plus illustrated rendering and inline plan expansion. Synthetic saved records were deleted. No real account was exported or deleted.

The existing ChatGPT connection's Refresh tools action completed after deployment without a displayed error. Open a fresh assessment to load the new resource; existing mounted components retain their prior code. Native ChatGPT iOS completion and real OAuth account linking remain live-host checks. This is staging deployment evidence, not public-directory approval or production deployment.

## Submission preparation deployment — 21 October 2026

Worker version `047ac61d-8bbb-4071-91f1-cfefc925656c` successfully deployed the
submission-preparation application code (`4f05344`) to the existing staging
workers.dev origin. Live public checks confirmed 16 tools, renderer-only resource
linking, OAuth discovery, guest-retention facts and identical preview/resource
HTML. The component resource hash is unchanged because this release changed
support/result copy and package tooling, not the generated component.

A labelled standalone Chromium demo completed both tracks with synthetic data,
exported its two guest results and confirmed their erasure. Its private key is
masked on screen and was not logged. This is not native ChatGPT/iOS evidence or
a production-account walkthrough. The support contact remains unset; production
remains inaccessible. See [submission status](submission/status.md) for the ZIP,
review materials, automated verification and remaining launch/host gates.

## Individual publisher/contact update — 21 October 2026

The owner confirmed individual publishing as Steven Kearney and steven@khimba.ai
for support/privacy. Worker `d0055f21-1020-4d03-867f-0228da79f86e` deploys the public
page presentation and configuration. Live privacy, terms and support checks each
returned HTTP 200 with the provider name and mail link; the public read-only MCP
preflight passed aside from its expected missing full reviewer-video URL.

The current local `pnpm check:all` passed 245 unit/integration tests and all 80
Chromium cases, with every per-file coverage requirement intact. The earlier Linux
and WebKit evidence predates this publisher-copy revision. OpenAI individual
identity verification, production authentication, actual ChatGPT/iOS testing and
final submission remain pending. The production contact is configured locally;
production ingress remains closed. No mailbox delivery test or production
deployment is claimed.

## Dedicated support/privacy contact — 21 October 2026

Worker `c2748b53-6a72-4168-b6b1-d55963ecf85d` deploys support@khimba.ai as the public
support/privacy contact. Cloudflare's email dashboard separately confirms an
active exact-address forward to the same verified owner destination as the
existing Steven address. The existing rule and disabled catch-all are preserved.

The full local gate passed 245 unit/integration tests and 80 Chromium cases;
coverage remains 99.64% lines and 97.22% branches, with every per-file gate intact.
Live privacy, terms and support each returned HTTP 200 with the new mail link.
Public read-only preflight passed except its expected missing complete video URL.
The earlier [Linux/WebKit run](https://github.com/steven-khimba/aiwards/actions/runs/39590732440)
passed the unchanged publisher-page code at 299103f. No delivery test, send-as
setup, production deployment, OpenAI submission or native-host verification is
claimed by this contact-only release.
