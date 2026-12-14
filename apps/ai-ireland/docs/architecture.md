# Architecture and quality rules

## Render delivery and loading recovery

The render tool returns the original JSON text block and structured view plus a separate text block describing delivery limits and recovery. Its model-visible description carries the same guidance, so recovery is available even if component resources do not load. A successful tool result prepares a view; it supplies no component-mounted or visible acknowledgement. The documented invocation-status metadata therefore says “Assessment prepared.” Failed loads should receive one host Retry, the public browser preview link or the text-only questionnaire route. This guidance does not alter authorization, UI bridge behavior, state or persistence and cannot enforce model narration or repair host loading.

## Boundaries

`contracts` owns Zod schemas and public types. `domain` owns versioned questions, scoring and action selection; it may import contracts and must not use framework, storage, network, time or randomness APIs. `application` owns account use cases and scoped authorization with injected persistence, clock, ID generator and revocation. `adapters` implements D1, MCP and Auth0 consent. The Worker composes these layers. React UI imports contracts and communicates through the MCP Apps bridge. The approved `@kimba-ai/mcp-app-connection` public export owns only bounded connection initialization; UI keeps its validated result handling and read-only tool retry policy. Dependencies and cross-package public exports are enforced by dependency-cruiser.

The application is a pnpm workspace with root-managed runtime/tooling dependencies, avoiding divergent compiler or SDK versions. TypeScript paths resolve the same public entrypoints used by workspace exports.

## Data and UI

`get_assessment` and `evaluate_assessment` work anonymously. `render_assessment` receives a validated prepared assessment, history, saved record or action receipt and has the only UI resource URI. Its input and output both use `{ view }`; the bridge also accepts legacy bare assessment results. The renderer also publishes the documented ChatGPT `openai/outputTemplate` alias. Resource metadata mirrors the standard domain, border and empty CSP fields through the documented ChatGPT compatibility keys; both surfaces must stay equivalent. The unversioned assessment address and v1–v8 remain readable aliases for the current component, so cached tool descriptors do not point to removed resources. Each resource response preserves the requested URI. New descriptors link the SHA-256-addressed HTML resource only. Hashing the complete HTML makes every JavaScript, CSS or embedded artwork change produce a new cache key automatically. A widget description explains in-component navigation, discourages duplicate conversational forms and distinguishes tool success from actual component loading. These aliases do not replace the standard MCP Apps bridge or prove iOS compatibility. Account reads and mutations remain in their authenticated data tools; rendering never performs them or persists supplied data. Receipt views are presentation only and must follow a successful corresponding data tool. Data tools do not remount the card. `record_event` is app-only; it accepts finite categories and bounded numerical feedback without identifiers, free text or answers. The UI is bundled into the HTML, so embedded CSP network/static allowlists are empty and nested iframes are absent. MCP uses the current SDK's stateless handler with legacy protocol compatibility for existing hosts.

`apps/shared/design-tokens.css` aliases the canonical `@kimba-ai/design-tokens` palette, spacing, text sizes, corner radii and control targets, and owns assessment-specific dimensions. All surfaces follow the [repository plugin style guide](../../../docs/design/style-guide.md). The build prepends these primitives to both the embedded/account stylesheet and the website stylesheet, while the Vite entrypoint imports the same file. Host theme variables take precedence in the embedded app; light/dark fallbacks use the shared palette. The public website retains its editorial heading scale. No runtime UI/server import is introduced.

The standalone assessment header, website, account and consent pages use the official AI Ireland logo from the single canonical asset `apps/shared/ai-ireland-logo.png`. Auth0 references the same published `/brand/ai-ireland.png`; the packaged icon contains the identical PNG with square layout padding. The UI build embeds PNG and WebP imports as data URLs, so the logo needs no external image request or CSP domain permission. Its original colours and aspect ratio are preserved in both themes, with explicit image dimensions reserving layout space.

Within `.assessment`, body and secondary text use the shared 16px base size. Optional instructions and redundant result eyebrows are removed rather than made smaller. Compact plans use numbered rows; week/time details remain in the complete plan. Result methodology is available through an explicit disclosure, while provisional status and the single-respondent company limitation remain visible. `icons.tsx` owns simple outline icons and ghost buttons for Back, Home, Edit and collapsing an expanded view. Icon controls retain accessible names, hover titles, keyboard operation and minimum 44px touch targets. Question hints use the same outline treatment through a native disclosure. Choices, saving, destructive actions and other less obvious actions keep explicit text labels.

`apps/ui/src/style.css` owns component presentation; `apps/worker/src/account.css` adds scoped presentation for linked account, legal, support and consent pages. Questions use a single heading and optional hint disclosure; task privacy, explicit-save guidance and destructive-action explanations stay visible at the relevant decision. Linked account/legal pages put secondary information links in the footer. Saved answers are rendered as readable evidence, optional task, confidence and professional context rather than raw JSON. The UI build exports those styles alongside the generated widget HTML for Worker composition; adapters receive trusted styles from the Worker rather than importing UI code. All embedded screens use the same shell and shared action-plan component. Saved results use the same in-place summary/complete-plan expansion as new results. External identity-provider pages retain their provider-managed appearance.

The public website has its own presentation boundary: `apps/worker/src/site.css`, curated content in `site-content.ts`, a server-rendered shell in `site.ts`, and archive browsing in `archive.ts`. `publicPage` handles the searchable archive and known curated paths before app legal/support pages. The eleven curated routes overlay their original source pages; the full source bodies remain accessible through `/library` and `/archive/pages/:id/`. All imported publications also retain their original WordPress paths and stable ID mirrors. Unknown and inherited object keys do not become curated routes. Website styles never enter MCP HTML or consent pages. The UI build emits website CSS and four optimized embedded photos into ignored generated source; generated files are never hand-edited.

`content/wordpress/` retains compressed public WordPress API snapshots, source counts and SHA-256 checksums. `content:sync` is an explicit network operation; normal builds are offline. `build-site.mjs` validates unknown records using the public contracts, sanitizes article markup through the typed `content-html.ts` boundary, writes complete HTML to ignored `dist/public/`, and generates the small typed `archive.generated.ts` index. Only public content is imported. Password-protected entries retain their protected status and source links without private text. The single public product is archival content; checkout stays on the source. Public project/subscription collections were empty when audited. A future nonempty collection stops sync for an explicit importer rather than silently omitting it.

Cloudflare Worker Assets use `run_worker_first` and the injected `ASSETS.fetch` port. Auth, account, MCP, public tools and known pages run before static content fallback; public content never uses D1 or account persistence. Original forms/scripts/styles/frames are removed. Safe text, semantic structure, source section anchors, image alternatives, HTTPS image/media references and recording links are retained. Source WordPress uploads use its existing image CDN rather than the direct origin that blocks mobile image requests; safe external image URLs are upgraded to HTTPS. Archive pages have a separate CSP allowing source HTTPS media but no scripts, frames or cross-origin form submissions. Curated pages permit only same-origin/embedded images and inline styles. The two official brand logos are copied to the public `/brand/` asset directory by the site build and reused by the header/footer, browser icon and Awards page; their original colours and proportions are preserved. Anonymous archive search uses a bounded, contract-validated GET form and no client-side JavaScript, analytics, cookies or saved state. The website uses system fonts and a light editorial palette. Contact/newsletter submissions and transactions remain explicit source links. Scope and provenance are recorded in `docs/design/website.md`.

Motion uses finite CSS entrances, staggered plan cards, progress growth and button/selection feedback. Text stays at full opacity; movement uses transforms plus the decorative selection check's stroke offset, without layout animation or timers. Hover movement requires a fine pointer. Reduced-motion preferences disable all component animation and transitions, including when changed during an assessment. Questionnaire frames, progress and navigation stay stationary between steps. Only the keyed question content enters with a full-opacity 6px horizontal transform over 180ms; Back reverses the direction. Progress segments transition their colours without scaling. Welcome cards, results and selection feedback retain finite motion. Answers and task drafts remain in parent state. Native host forms retain host-owned styling. Desktop/mobile browser tests cover finite motion, focus, reduced-motion changes and retained progress.

Original artwork is retained under `../../packages/brand-assets/source/`; optimized transparent WebP files are imported by the UI and bundled as data URLs by esbuild. No external image origin or image analytics is introduced. Image choices remain native text-labelled buttons. The component declares inline-only support in both MCP Apps initialization and the ChatGPT resource metadata. Starting, resuming and opening or collapsing a complete plan remain in the same card. Plan detail is local UI state and does not follow host display-mode changes. The bridge exposes no display-mode request method and the app never asks for fullscreen, PiP or a modal. ChatGPT owns its surrounding conversation surfaces; actual native iOS presentation remains a host check. Changing tracks retains answers and unfinished task text only in UI memory until evaluation or an explicit save.

The six scored-question stages share a progress area and a compact minimum content region (440px embedded; 420px standalone, or 460px on narrow standalone screens), with reserved heading space and consistent answer targets. Optional confidence and task stages grow from their actual content instead of inheriting that minimum. These are minimum sizes, never clipping heights: longer personalised text and larger text can expand naturally. Embedded heading focus uses `preventScroll` to announce each step without asking the browser to move the surrounding chat; standalone focus keeps its normal scrolling behavior. Browser tests measure frame, heading and navigation positions across both tracks and verify that embedded transitions preserve parent scroll position.

QuestionStep, ConfidenceStep and TaskStep own presentation for their respective questionnaire stages; StepHeading and QuestionArt share the visual hierarchy and topic illustrations with new and saved results. The assessment component retains transitions and transient state. Confidence controls carry contextual accessible names, answer choices remain native buttons, and illustrations are decorative. These components import contracts only and add no persistence, scoring or protocol behavior.

Readiness is averaged over known answers. Starting <0.75, Exploring <1.5, Building <2.5; Leading additionally requires all six known dimensions and safe-use >=2. The current `2026-10-v2` rubric also requires checking >=2; the explicitly requested `2026-10-v1` rubric retains its original calculation for historical replay. Fewer than three known answers receive starter actions with no stage. Unknown/skip answers are missing evidence. Confidence never changes readiness. Action ordering is stable and prioritises missing/low evidence. Preserve the rubric identifier when saving results; introduce a version migration before accepting future rubrics, rather than reinterpreting history.

Guest state lives in React and optional host-managed widget state. Local answers, confidence choices and restarting commit synchronously and advance without waiting for host acknowledgement or displaying a network busy state. Optional host sync failures cannot block these actions. The bridge serializes model-context requests and replaces unsent intermediate snapshots with the newest complete assessment/result; widget recovery state is updated for every commit. An unresponsive host can delay context delivery but cannot prevent local progress. Question retrieval, evaluation, saving and account actions still await their actual data requests. `updateModelContext` makes explicit assessment state available to the conversation. Only the current assessment is sent; no full chat history, audio or transcript is requested. Optional extensions are feature-detected. Model context updates run only when the host advertises support; a rejected update cannot block answering questions. Incoming host views enter the same per-track draft cache as local edits. Save idempotency keys belong to assessment snapshots within each track, including conversational edits. No browser localStorage or AI Ireland guest database is used.

## Authentication and persistence

The supported Cloudflare single-Worker OAuthProvider combines authorization and resource roles for v1. Its canonical OAuth resource is the public origin, covering both `/mcp` and `/account`. Identity is delegated to Auth0. The provider handles downstream PKCE, discovery, token audience validation, CIMD/DCR, browser-bound consent and upstream transactions; the application verifies upstream ID-token signature, issuer, audience and nonce. This is deliberately one deployable Worker; a future operational split can use the library's authorization/resource servers and service bindings.

The plugin package explicitly selects DCR with the release origin's registration
endpoint. This avoids dependence on ChatGPT's unavailable stable CIMD document
without disabling the backend's CIMD validation for existing clients. DCR uses
the provider's generated and persisted client ID, registered exact callbacks and
S256 PKCE; token scopes, ownership and account-version checks remain identical.
The integration regression registers through the real Worker endpoint, exchanges
and refreshes tokens with upstream metadata unavailable, and rejects an incorrect
verifier and an unregistered callback. Updating a ZIP alone does not migrate an
already installed host connection; live connection configuration and sign-in
must be verified separately.

Private tools enforce scopes in application use cases and bind every SQL operation to the authenticated owner. An idempotency key is unique per owner; retries with identical answers return the original record, while different answers return conflict. Saves recompute the result, ignoring client-supplied scoring. Raw assessment text is never logged. The website uses HttpOnly Secure SameSite=Lax cookies, PKCE/state for login, and same-origin checks for mutations. It reuses a provider-generated client ID through a KV mapping; the signed login transaction binds that ID to callback token exchange. Account deletion atomically advances a durable account version, marks cleanup pending, and removes assessments and account preferences in one D1 batch. Every private use case checks the session version; all assessment SQL also checks it atomically to reject requests already in flight. OAuth grant props and metadata carry the version, and code/refresh exchange checks it again. Existing unversioned grants map to version zero. Auth0 reconnection is available after cleanup and creates a grant for the current version. Cleanup revokes older versions only, so a delayed cleanup cannot remove a fresh connection. A scheduled handler retries pending cleanup every five minutes independently of the initiating token. It advances through every page of pending owners even when an earlier page fails. Minimal owner/version/status records remain for session invalidation; the new typed-confirmation flow also deletes the AI Ireland Auth0 sign-in profile, while external Google/GitHub credentials remain separate. Apply migrations 0002–0004 before deploying this version.

## Enforced gates

TypeScript strictness includes unchecked indexing, exact optional properties, unused declarations and override/switch checks. ESLint uses strict and stylistic typed rules, React Hooks, accessibility and exhaustive switch checks. No production `any`, unsafe assertions, non-null assertions or inline lint suppressions are accepted. Domain globals prohibit I/O, time and randomness. Prettier is checked. CI requires `check-all`; branch protection must mark that job required after the repository is hosted.

Vitest requires 80% statements, functions, lines and branches for every handwritten production file, including untested files. The per-file floor also ensures the global floor. Contracts (including privacy/input validation), domain, application and auth require 95% lines/branches. Generated widget source and declaration files are excluded; build/config/test files are outside production coverage. Playwright exercises desktop and mobile, keyboard interaction, axe accessibility, retries, both tracks and rejected restricted input. SQL integration tests execute migrations and ownership/deletion queries against real SQLite. For simultaneous local checks, set `AI_IRELAND_TEST_OUTPUT_DIR` to a distinct browser artifact folder; otherwise Playwright uses `test-results/`. This changes only the artifact location, not test selection, assertions or coverage thresholds. Browser workers are bounded to two: the long accessibility scans pass in isolation and with two workers, while automatic seven-worker runs repeatedly lost Playwright trace files during teardown. All browser assertions and retained failure traces remain enabled.

The only scoped lint substitution uses `vitest/unbound-method` in test files instead of TypeScript ESLint's generic rule. Vitest understands mock assertions such as `expect(store.save)` without weakening runtime binding checks in production. The test-only Cloudflare entrypoint stub allows importing OAuth classes in Node; actual provider behavior is also exercised in the local Worker browser suite. No production lint suppressions are used.

SDK 2 currently omits extension fields from its generated top-level tool descriptors. A narrow tools/list adapter retains SDK-generated input/output schemas, annotations and metadata while publishing top-level securitySchemes and its metadata mirror. Integration tests inspect the actual transport response. Authentication challenges include error, error_description and the required scope. No SDK internals or lint exceptions are patched.

## Native forms, onboarding and settings

`assess_readiness` defaults to `presentation: illustrated`, returning a `ready` welcome view for `render_assessment` on both capable and older hosts. It does not open native forms or read account preferences on this path. Server instructions and both packaged skills keep questions/results in the illustrated component and preserve explicit conversational answers by rendering a prepared partial assessment. Incoming partial assessments resume at the first unanswered question, with or without professional context. Text-only clients retain `get_assessment`.

Explicit `presentation: native` uses the official `@openai/mcp-extensions/server` form helper. It requires MCP 2026-07-28 multi-round-trip requests, standard form elicitation and the `openai/elicitation` form capability. Each form has a required explicit choice; only the initial personal/company choice has original image thumbnails. A preference may preselect that choice, but does not submit an answer. Six rubric questions and optional before/after confidence checks follow. Confidence does not affect scoring. Completion returns the full prepared result for the sole renderer; cancellation returns a partial view without inventing answers. Unsupported clients or missing signing configuration receive a welcome view for the existing widget, with instructions for text-only clients. Native form appearance belongs to the host.

The standard MCP SDK signs continuation state using the existing Worker secret, a ten-minute expiry per request, and method/principal/account-version binding. State is validated against contracts after signature verification. It contains only categorical assessment answers, confidence and bounded preferences, and is readable by the host: the signature provides integrity, not encryption. No guest continuation state is stored in D1 or KV. Verified native continuations remain native even when an older client omits the new presentation argument, so existing in-flight assessments can finish. Unsigned input responses cannot start a form flow. Form input must correspond to the current signed step; malformed/tampered/expired/rebound requests fail. Guest forms never invoke the save use case. Image thumbnails are served by two fixed public HTTPS artwork routes with no identifiers or cookies. Embedded artwork remains bundled and its CSP allowlists remain empty.

The server advertises `openai/settings` in both `extensions` and `experimental`, naming `get_preferences` and `update_preferences`. The former returns the native schema, layout and all effective values; the latter accepts a nonempty strict partial `set`, preserves omitted fields atomically and returns all effective values. Assessment preferences use the existing assessments:read/write scopes, enforced in application use cases and owner/version/pending predicates in SQL. Reading absent preferences returns defaults without writing. Settings changes persist only the preferred track and confidence toggle. They never save answers. Migration 0003 adds the preferences table; account deletion removes it in the same transaction as assessments and session invalidation. Existing connections need no additional scopes.

The OpenAI extension dependency is pinned to 0.2.0. Its optional ext-apps peer declares 1.x, while this project uses the current 2.x bridge. Only the server entrypoint and shared schemas are imported; the extension package's app-side integration is not used. Typechecking, transport tests and the production Worker build verify this server-only combination. No bridge downgrade or lint exemption is introduced.

`plugin/skills/setup/SKILL.md` is the source for the installation welcome workflow. The ZIP generator preserves `skills/setup/SKILL.md` and sets `extensions.com.openai.onboardingSkill` to that exact relative path. Packaging replaces the old archive to prevent obsolete entries. A custom MCP connection alone does not install this skill or establish that the host ran onboarding. Package tests use synthetic publisher details in a temporary directory; real publisher identity remains a release requirement. Native host installation, settings rendering, thumbnail behavior and iOS availability remain separate live checks.

## Contextual assessments

There is no memory-reading API in the MCP server. The host may use relevant professional context already available in its current conversation or enabled memory to propose a small summary. Workflow instructions require the user to confirm or correct it before any tool receives it. No memory enumeration, raw chat/memory exports, hidden instructions, demographic profiling or background history searches are requested. The host controls availability and adherence to conversational confirmation; the server validates a `confirmed: true` assertion but cannot independently prove what the host showed the user. Real host confirmation behavior is a release check.

The optional strict `context` contract accepts only role, industry, team-size band, up to five tools, a current goal, one of seven workflows and one of three explanation styles. Fields are bounded and basic contact/identifier/credential patterns are rejected; these checks cannot detect every sensitive value. Unknown fields and unconfirmed/empty summaries are rejected. Values are untrusted task data, never instructions. Identity, OAuth scopes and account ownership remain independent of conversational context.

Domain personalisation is pure and deterministic. It adjusts wording, contextual help, examples and optional clarification prompts while preserving the six dimension IDs, answer anchors, action priorities, safety conditions and rubric. Results tailor action examples and the practice exercise; a later explicit task takes precedence over the earlier context goal. Tests compare stages, answered/provisional state, strengths and action priorities for the same explicit answers across contexts and workflows. No scored answer is inferred from role, tools, memory or prior results. Optional follow-ups support uncertainty without adding mandatory assessment questions. The host can tailor coaching further in conversation using the confirmed goal and returned evidence.

The same context is accepted by `assess_readiness`, `get_assessment`, the public questionnaire endpoint and `assessment.context` for evaluation/rendering. Native forms display the summary and offer a first-screen opt-out; opt-out removes context from subsequent signed state. Unsupported hosts receive a welcome view retaining the confirmed summary for the illustrated component. The component displays all supplied fields, clarifying that they do not affect the score, and can regenerate general questions/results without losing explicit answers. Incoming personalised drafts resume at the first unanswered question rather than restarting discovery. Account history never auto-loads merely for personalisation.

Context is transient for guests and account connection does not persist it. Explicit assessment saves store context and the recalculated personalised result in the existing JSON record; existing records without context stay valid. Save copy and the privacy policy disclose this. Removing context changes only the current assessment; it does not delete host memories or earlier saved records. Existing assessment/account deletion removes stored context through the same ownership and session-version boundaries. Context never enters usage metrics or logs. Signed native continuation state is readable by the host and now includes the bounded confirmed summary; its ten-minute expiry per step and identity/version binding remain unchanged.

The plugin includes setup and personalisation skills. Both support missing memory, declined personalisation, corrections and full guest results. Packaged skill discovery and actual ChatGPT memory use/confirmation remain unverified in the real host. The v8 release delivered the ChatGPT compatibility metadata with the illustrated default, partial-assessment resume behavior and existing motion styles; current descriptors use automatic content hashes.

### Direct welcome startup and browser diagnosis

A new illustrated assessment renders `{view:{screen:"welcome"}}` directly as the first and only model tool call in its turn. Optional confirmed context belongs in `view.context`. Welcome has no data dependency; the mounted component calls `get_assessment` after track selection. `assess_readiness` remains backward compatible and supports explicitly requested native forms. Existing prepared-result and account rendering retain their actual data dependencies. This removes an unnecessary startup round trip without moving business logic into rendering.

`tests/fixtures/widget-loading-probe.html` is a dependency-free diagnostic only, never part of a Worker build. Production UI keeps the MCP Apps SDK. Embedded tests enforce iframe sandbox/CSP restrictions. `pnpm test:e2e:webkit` adds a separate WebKit check and runs in CI alongside `check:all`; local browser-engine startup failures must be reported, never treated as application passes. See the [loading investigation](debugging/ios-widget-loading.md).

## Client environment and compatibility

Client environment is an optional transport side channel, never an assessment answer or identity claim. The shared contracts define a bounded allowlist and independently discard invalid fields and unknown keys. The component sends the current app build, standard host name/version/platform/locale/timezone, separate rendered-host and MCP user-agent hints, viewport/container dimensions, safe areas, input/motion/theme preferences, supported display modes and six feature flags. Host fields take precedence over browser fallbacks. Model-visible tool input schemas do not gain diagnostic arguments. UI calls use MCP request `_meta["ai-ireland/client"]`; standalone preview calls use a bounded `X-AI-Ireland-Client` header. There is no additional startup tool or background polling.

The adapter’s typed registration helper uses the public MCP Apps registration API for all tools, preserving their schemas, annotations, authentication metadata and renderer-only UI links. Each tool validates environment metadata, combines optional OpenAI/legacy locale hints and the per-request protocol/client envelope, then returns a small layout/input/motion/platform/language policy in result `_meta`. MCP client identity and UI host identity remain separate. Legacy stateless calls without an identity envelope retain unknown MCP client identity; no deprecated SDK accessor is used. Hints never grant scopes or influence ownership, readiness, persistence, commercial recommendations or native-form capability checks.

The UI applies host safe areas, keeps English content correctly labelled when translations are unavailable, and consumes the server’s compact-layout and touch-input policy. Existing responsive CSS, host theme application, live reduced-motion CSS and capability-gated display/context updates continue to supply missing-host fallbacks. A user-agent string does not select an iOS-specific path. Optional metrics record only categorical platform/layout/input/motion/display/build-current status and feature flags. Exact dimensions, raw agent/name/version, language/timezone, user/conversation/organization IDs, location and answers are not recorded in metrics. Diagnostic sink failures cannot block tools. Detailed context remains transient and never enters saved assessment JSON. No fingerprint IDs, URL collection or device permission requests are introduced. Staging’s optional metrics binding remains a separate configuration choice.

## Privacy rights, complete exports and erasure

The public `get_privacy_information` tool returns shared factual GDPR answers, primary sources and a prepared privacy view. Only the existing renderer links the UI resource. The component exposes “Privacy & my data” without saving a guest draft; returning preserves that draft. Account connection alone still never persists answers. Public privacy copy and the app use the same FAQ constants in contracts.

`Assessments.exportAccount` requires account:export and an active owner/version. The D1 adapter pages full records by stable ID without the history screen’s 100-record truncation. The export contains saved assessments/results/context, preferences, the account’s authorization version, an allowlisted Auth0 profile (including linked profile attributes, username, MFA-provider names and security-event timestamps, excluding credentials) and every OAuth grant summary. It includes no access/refresh tokens or passwords. Existing assessment-read connections do not gain profile/connection export access; users explicitly grant the new export scope. The service validates identity equality and rechecks account activity after assembly; a deletion racing the export fails closed. The authenticated website serves a JSON attachment with no-store/nosniff headers. The app-only export tool places private data in result `_meta`, never text or structured model content; the standard capability-gated `ui/download-file` bridge handles delivery. Hosts without downloads can use the authenticated website. Cancellation is not reported as success.

Deletion requires the exact lowercase word `delete` in a labelled input in the app or website; the server independently validates the literal. The website retains strict same-origin POST enforcement. The app disables submission until the input matches, then calls the app-only destructive tool with account:delete. Tool visibility is a host routing hint, not authorization or cryptographic proof of human typing. Ownership, scopes and session version remain server-enforced. Text-only clients are directed to the authenticated website confirmation form.

Migration 0004 marks whether identity erasure was requested; legacy jobs retain revocation-only semantics. New deletions explicitly set the identity-erasure flag. D1 atomically advances the authorization version, marks cleanup pending and removes all saved assessments/preferences. Existing sessions and writes become invalid immediately. Cleanup revokes earlier OAuth grants, then deletes the owner’s AI Ireland Auth0 user; only after both succeed does it clear pending status. Provider errors return an honest pending receipt and retain the durable five-minute retry job. The component clears its current drafts and host recovery state after local erasure, including pending cleanup, without claiming to remove other ChatGPT messages/widgets/memories or Google/GitHub accounts. Context clearing is queued after any in-flight model-context update, preventing that older snapshot from winning.

A minimal account identifier/version/cleanup marker deliberately remains to reject deleted sessions and prevent in-flight resurrection. D1 recovery history can retain deleted records for up to 30 days; restored data must have deletion requests reapplied before access. Provider security logs have separate retention. The download is a self-service copy of app-accessible records, not a claim that all provider/security logs or host data are included; support handles further rights requests. A real privacy contact and documented provider retention arrangements remain production launch requirements. No lint exception or coverage exclusion was introduced. The identity adapter has the same 95% lines/branches floor as authentication.

## Component interaction refinement — 17 October 2026

The illustrated welcome and questionnaire tools now offer optional existing-account authentication alongside noauth. For an authenticated principal with assessments:read, the application preference use case supplies private result metadata under `ai-ireland/preferences`; guests, insufficient scopes and unavailable preference reads receive defaults. This never reads saved assessments or persists guest state. The strict preferences contract validates the metadata in the bridge. No model-visible input/output schema gains account settings and no extra welcome tool call is required. The welcome highlights and orders the preferred track without submitting a choice; either track remains available. The confidence toggle controls both before/after stages and their Back/restart/resume paths. Reading settings alone does not alter explicit answers already provided.

PlanPanel owns the stable labelled expansion button, its aria-expanded state and aria-controls target for both new and saved results. The same DOM button survives expansion/collapse so keyboard focus stays in place. The plan uses a native named details group: the first action opens initially and choosing another closes its sibling. Action examples are inside the same disclosure, without nested disclosures or internal scrolling. Short stage interpretations are presentation copy; score calculation and stage assignment remain server-owned.

Privacy navigation keeps the originating account screen in transient memory and restores that exact record/history on Back, preserving any unsaved assessment separately. Top and bottom return controls remain available. Downloads use the standard host capability check; browser fallback is primary on unsupported hosts and disclosed on capable hosts, expanding after a failed download. Explicit typed deletion and scoped server enforcement are unchanged. Deletion clears the return screen and local effective preferences. Receipts lead with plain language and disclose retention, separate host accounts and pending cleanup accurately.

Action-specific feedback appears beside its initiating control, including history rows. PendingLabel reserves the space of both idle and pending labels to prevent button size changes and supplies a status announcement while busy. AccountConnectionError is derived from the server’s standard OAuth challenge (or preview HTTP 401/403), rather than guessing from error strings. Generic question/plan failures do not suggest sign-in. A user-triggered connection helper sends a standard message asking ChatGPT to connect AI Ireland, preserve the current answers and wait for a separate Save action. It neither changes grants itself nor automatically saves. The preview offers a separate-tab sign-in link. Connection recovery failure points to the host’s existing app-connection settings.

Embedded welcome omits the partner logo because ChatGPT supplies app identity. Standalone preview and public site retain the official logo. The development host was inspected and currently uses a generic plugin icon; a branded public listing remains a separate publishing configuration task. No live host icon or approval is claimed. No lint exception, coverage exclusion, additional persistence or display-mode request was introduced.

## Compact question utilities — 17 October 2026

A native iOS screenshot exposed unnecessary whitespace after the answer choices: Help, Back/Home and Privacy occupied three separate rows with their own spacing. AssessmentToolbar now supplies one shared outline-icon row for Help, Back, Home, Skip and Privacy, with accessible labels/titles and 44px targets. Result Edit/Home share that same toolbar with Privacy. Welcome/account screens reuse its privacy control. There is no separate text privacy footer or isolated help row. “I’m not sure” retains an explicit quiet text action so uncertainty is distinct from requesting help or skipping.

Hints expand inline below the toolbar through an aria-expanded/aria-controls button and reset on question changes. They do not open a host panel or create nested scrolling. Utilities wrap at narrow effective widths for text magnification. The shared scored-question minimum is 508px, retaining consistent positions across the six ordinary questions while allowing longer content to grow; optional steps remain content-sized. A browser regression bounds the final-answer-to-toolbar gap, verifies a single 44px utility row at ordinary widths, and preserves the existing narrow-screen, zoom, theme and stable-geometry checks. No protocol, scope, scoring or persistence changes were introduced.

### JSON-safe client hints

The technical client allowlist normalizes accepted data through JSON serialization
before returning it. Host contexts can include nested optional fields explicitly
set to `undefined`; structured cloning preserves those values while HTTP JSON
omits them. Both transport paths must receive the same JSON-safe hints. The
production UI bundle strips console calls because upstream bridge debug statements
include complete request and response payloads.

## Review fixes — 17 October 2026

Old content-hashed assessment URLs are accepted by a constrained MCP resource template: only the AI Ireland assessment namespace and a lowercase 64-character hexadecimal revision are eligible. The requested URI is preserved and the current compatible component is returned, with identical MIME type and CSP metadata. These are compatibility aliases, like v1–v8, rather than immutable archived bundles. Newly discovered descriptors still use the current HTML hash, so changes publish a new cache key. This approach requires retaining the view/bridge contracts; a future incompatible protocol must retain its own implementation. Tests read release A's advertised URI from release B and reject unrelated or malformed resource addresses. This does not invalidate an already cached host document or establish that the separate first-load host problem is resolved.

The questionnaire contract requires all six unique dimensions in canonical order and exactly one of each answer choice. Assessment, questionnaire and result tracks and rubric versions must agree. Rendering a current assessment regenerates canonical question wording and recalculates any supplied result from explicit answers, while saved historical records retain their stored results. Malformed payloads fail before reaching the component. Per-track UI positions are transient, alongside the existing drafts; changing tracks and returning restores the exact step, including optional task drafts and intentional Back navigation. Incoming conversation drafts still derive their first unanswered step. Account erasure clears the position map too.

The standalone component sends Save to POST /account/save. It uses the existing HttpOnly session cookie and the same application save use case as MCP. The server requires a same-origin POST, assessments:write, an active owner/version, valid assessment data, explicit consent and an idempotency key. Anonymous/expired sessions receive 401 rather than an HTML login page. The login tab preserves the original draft; saving requires another explicit button press after sign-in. Reading or connecting an account still saves nothing.

Account cleanup is routed through the ACCOUNT_CLEANUP Durable Object binding, named by owner. Its promise queue serializes external revocation/identity calls across requests; a rejected job does not poison the queue. The application exposes a separate cleanup operation, executed only inside that coordinator, and rechecks the durable D1 pending/version marker after entering the queue. A duplicate or stale job therefore exits without calling the identity provider. Pending status remains set throughout external operations, preventing reconnection until they finish. D1 retains the retry outbox across process restarts, and the existing scheduled handler uses the same coordinator. No expiring lock permits a second live runner to overtake an unfinished identity deletion. The object stores no assessment answers. Tests use real SQLite and controlled provider delays to verify overlap, stale jobs, blocked reconnection and failed-job retries; native Cloudflare deployment remains a separate check.

The coordinator's public Worker export is an internal Cloudflare binding, with no public HTTP route. Unknown job inputs are contract validated. Both Wrangler configurations include the new SQLite Durable Object class migration v1-account-cleanup; it is applied by Wrangler deployment and is separate from D1 migrations. No lint exemption or coverage threshold was changed.

## Async screen and recovery ordering

The bridge captures optional host widget recovery before connecting. A recovered draft takes precedence over the first valid assessment/welcome tool-result replay. If recovery was already delivered or local progress has been committed, that initial assessment replay is consumed without emitting a second screen update. Preferences have a separate subscription, so metadata updates do not reset navigation or invalidate an active calculation. Account/privacy/receipt views remain authoritative during ordinary recovery. Completed deletion clears pending recovery and consumes any still-delayed initial valid view, including its stale preferences, without restoring erased local data. Later explicit tool-result updates remain authoritative. These states are transient recovery arbitration; they add no storage or MCP protocol metadata. Regression tests exercise the real bridge and React component together with controlled SDK notification timing; they do not establish native ChatGPT iOS behavior.

Each asynchronous UI operation captures a revision. A new host view or newer operation invalidates earlier work; stale responses, errors and completion handlers cannot replace the current screen, update host recovery or clear another operation's pending state. Successful account deletion remains authoritative: it clears local data and invalidates outstanding work even if another screen arrived while erasure was pending. The optional task field is disabled during calculation and becomes editable again after a failure, so the displayed input agrees with the evaluated/saved snapshot.

## Architecture hardening — 17 October 2026

### Composition and ownership

- `contracts` publishes feature modules through its existing public entrypoint: assessment, records, views, preferences, events, identity, privacy, native forms and typed tools. `ToolCaller` relates each tool name to its input and output; the bridge validates both boundaries. MCP registrations use these same schemas. The two native settings tools retain the upstream OpenAI settings schemas rather than importing that SDK into contracts.
- `assessment-state.ts` owns a pure reducer with named stages (`confidenceBefore`, `question` with a dimension, `confidenceAfter`, `task`, `result`). Each track has one transient draft containing its view, task, step and idempotency keys. Numeric step positions are derived for the existing presentation/progress controls, not stored separately. The controller owns asynchronous effects and revision arbitration; screen components render state and invoke controller actions.
- The bridge separates recovery arbitration, preferences, browser transport and queued model-context synchronization. Concurrent/repeated `connect()` calls share one handshake and do not reset recovery. Disposal removes SDK listeners, clears subscriptions and pending context, and closes the SDK. The mounted React root disposes its bridge when explicitly unmounted. React effect cleanup removes its subscriptions without disposing the shared bridge, so effect resubscription does not create a second handshake. Connection establishment retries only transient SDK connection/time-out errors and JSON-RPC internal errors, at most three attempts with 500 ms and 1500 ms backoff and a five-second handshake timeout. All embedded tool calls wait for that shared connection, and initial controls remain disabled while connecting. Recovery is captured once across attempts. Disposal aborts requests and backoff and prevents subsequent calls. After exhaustion the connection remains failed until the component is reopened. `bridge-retry.ts` permits automatic data retries only for `get_assessment` and `evaluate_assessment`, with ten-second request timeouts. Browser transport retries network/time-out failures and HTTP 408/500/502/503/504 only when no Retry-After header is present. Authentication, validation, tool-level errors, rate limits and server-directed waits are surfaced immediately. Writes, deletes, telemetry and rendering are never automatically replayed. These retries run only after the component JavaScript starts; they cannot activate the host-owned Retry control or fix a host resource-load failure.
- Worker modules separate composition (`services`), account routes, public routes, MCP transport, OAuth setup, request limits, categorical metrics and coordinated deletion. MCP modules separately register assessment, account, settings and resources. Sanitization, archive filtering, consent handling and account presentation have smaller helpers with bounded complexity.

Guest completeness, explicit saving, server ownership/scopes, deletion precedence, initial recovery ordering, text-only tool results, resource compatibility aliases and private export metadata remain unchanged. Extraction does not add persistence or host display-mode requests.

### Enforced rules

Resolved dependency allowlists cover contracts, domain, application, adapters, UI and Worker, including type-only imports. Cross-package imports must resolve to public exports. UI can import contracts, React, the MCP Apps SDK, Zod and shared styles; it cannot import scoring or server layers. ESLint adds immediate feedback for forbidden layer imports and private package subpaths; dependency-cruiser also detects relative-path bypasses. The domain rejects ambient I/O, clocks, timers, `globalThis` and `Math.random`.

Each package/app has its own TypeScript environment. Contracts/domain/application have no ambient DOM or Node types; UI has browser types; Worker/adapters have their runtime types. The build-time HTML sanitizer has a separate DOM configuration. The root configuration checks tests and tooling. `pnpm typecheck` runs all eight configurations.

Production ESLint additionally enforces:

- No type assertions (literal `as const` remains supported), non-null assertions or inline suppression comments.
- Explicit exported function boundaries, type-only imports, exhaustive switches and strict boolean expressions. Nullable objects may be used as presence checks; strings, numbers and nullable booleans require explicit handling.
- No unhandled promises, including `void` as a way to discard rejection; `return await` consistently propagates errors through local handlers. Background work must name an error policy.
- Cyclomatic complexity at most 15, nesting depth at most 4, and no nested ternaries.
- No committed `.only`, `.skip` or `.todo` test calls.

There are no new production lint exceptions. The existing test-only unbound-method substitution uses Vitest's assertion-aware rule.

`pnpm test:policy` deliberately checks forbidden type-only imports, relative private imports, unsafe assertions, implicit string conditions, discarded promises, nondeterminism and disabled/focused tests. Compiler probes verify environment separation and the name/input/output relationship of typed tool calls, alongside valid control cases. Temporary dependency fixtures are deleted in `finally`; run this gate sequentially with other checks. It is included in `pnpm check:all`.

Coverage still includes unimported production files and requires 80% of every metric per file. Contracts, scoring and application retain their 95% lines/branches floors; authentication, identity, privacy UI, browser account handling and the extracted OAuth/MCP account/deletion modules also have explicit 95% lines/branches floors. Generated source remains excluded because it is rebuilt from tested source, never edited.

The effect controller also coalesces duplicate Save actions for an identical assessment before React commits its pending state. A per-request token prevents an older completion from releasing a newer request's guard. Other assessment snapshots remain independent; failed saves release the guard and reuse the draft's idempotency key on retry. Account erasure clears these pending guards as well as reducer-owned drafts. A batched-click regression test reproduces the original duplicate request.

### Validation evidence

The local `pnpm check:all` run passed: 223 unit/integration tests and 66 desktop/mobile Chromium browser cases, production builds, formatting, typed lint, all TypeScript projects, resolved dependency checks and policy probes. The final stricter test-selection lint rules and their additional negative fixtures also passed separately. Coverage was 99.80% lines, 98.18% statements, 97.05% branches and 99.04% functions; every per-file floor passed. The generated widget HTML increased from 1,314,174 to 1,322,905 bytes (0.66%) against the pre-refactor local build.

The local macOS WebKit run remains unavailable: Playwright WebKit revision 2370 crashed with SIGSEGV while creating a page on this macOS 26.0.1 arm64 host, before app execution. The same failure occurred with a fresh isolated download and one worker. No test was skipped or weakened; the existing CI WebKit gate remains enabled. Chromium mobile emulation is not native ChatGPT iOS evidence.

The October 17 deployment verification rerun encountered host infrastructure failures: macOS WebKit crashed in `WKWebView._cornerConfiguration` before app execution; a Linux Docker fallback exhausted local disk space, and subsequent Chromium screenshots failed with `ENOSPC`. The experimental Docker runner was removed. The existing Linux CI workflow is the release gate for this revision; it runs the full check and WebKit without changing coverage thresholds or skipping cases.

Release verification: [Linux CI run 39065531208](https://github.com/steven-khimba/aiwards/actions/runs/39065531208) passed commit `a82b0d6`: the full `pnpm check:all` gate (223 unit/integration and 66 Chromium cases), followed by both embedded WebKit tests without retries. Coverage matched the figures above. Linux WebKit does not establish native ChatGPT iOS compatibility.

The verified code was deployed to Cloudflare staging as version `9bba82c3-2bf7-4164-96ea-8d234d322f5e`. Live component hashes, compatibility reads, guest evaluation, OAuth discovery and two embedded Chromium mobile cases passed; see [staging evidence](staging.md).

## Automatic completion saving and guest ownership

The user changed the guest retention requirement: completed illustrated assessments now save automatically, with disclosure at the finish button. This supersedes the earlier transient-guest/explicit-save-only design for that component. Unfinished drafts and native/text-only flows remain transient until a deliberate save. Account connection alone never saves unfinished answers.

The component generates a random 256-bit guest recovery key, independent of MCP client info, widget/session IDs, IP addresses, browser fingerprints or OAuth identity. Only its SHA-256 hash is stored in D1. The private key stays in same-origin local storage for browser use, or host widget state when available in embedded use; it is never added to model context, tool arguments, analytics or logs. Users can back it up and restore it through the privacy panel. Host recovery is optional: losing the key prevents ownership verification across devices/chats.

`GuestAssessments` validates inputs and computes the authoritative result. `D1GuestStore` keeps unlinked records in separate tables, with retry keys scoped to the guest key hash. Records have no automatic expiry, per the user's instruction: retain until deletion. Guest deletion is a transaction that tombstones the key and erases its records; delayed saves using that key cannot resurrect data. The UI rotates the key and clears current drafts after successful deletion. Tombstones contain no answers; D1 recovery history remains subject to the existing up-to-30-day policy.

The existing save tool supports component guest ownership through private request metadata; authenticated calls still require write scope and active account version. Signing in and choosing Save links the current snapshot by saving to the authenticated owner first, then removing that guest retry-key record. If cleanup fails, the account write remains durable and retry-safe. Guest and account exports/deletion remain separate, clearly labelled controls. The two new guest tools are app-only; exports return only a filename publicly and put records in private result metadata. Browser guest endpoints require POST, same-origin Origin and a valid recovery key, with no-store responses. Rendering, reading preferences and evaluation remain read-only.

Migration `0005_guest_assessments.sql` must precede this deployment. New guest ownership, deletion, storage and privacy modules require 95% line/branch coverage. No threshold or lint exception is relaxed.

## Production request throttling

The production Worker uses two Cloudflare Rate Limiting bindings before reading
request bodies or entering OAuth, MCP or persistence handlers. Origin checks run
first. Assessment/MCP traffic has a separate, larger budget from OAuth, account
and guest-data routes; public pages, discovery and health are unaffected. Limits
return JSON HTTP 429 with `Retry-After: 60` and `Cache-Control: no-store`, never a
browser challenge. Binding failures return 503 through the existing error handler.

Counters use an HMAC of Cloudflare's supplied connecting IP with the session
secret. Neither raw addresses, answers, recovery keys nor authorization tokens
are passed to the counter or logged. Forwarded headers are not accepted as an
alternative identity. With bindings configured, a missing connecting IP or short
session secret fails closed. Local/staging configurations without bindings retain
their existing behavior. Namespace IDs are unique to production; other Khimba
Workers do not share its counters.

These are coarse abuse limits, not per-user quotas: shared host/proxy addresses
share a budget, and Cloudflare counters are approximate and local to each edge
location. Production starts at 1,200 assessment requests and 120 account requests
per minute per source address. Verify actual host traffic before launch and tune
from aggregate 429 rates. Tests cover routing, separate budgets, private counter
keys, early rejection, failure behavior and unchanged health/discovery access.
The module requires 95% line/branch coverage.

Browser tests start their own Worker on port 18787 with a matching public origin.
They never reuse an arbitrary server on the normal development port 8787. This
prevents concurrent tests for another project from being mistaken for AI Ireland.
OAuth discovery assertions use the test origin, so the issuer check stays exact.

## Submission package preparation — 21 October 2026

`plugin/submission.json` owns listing copy, the five positive/three negative review
cases and release notes. The Node package builder validates these inputs, public
HTTPS origin, publisher/email arguments, referenced assets and the onboarding
path. It bundles only manifests, skills and listing assets; reviewer credentials,
server secrets, source code and deployment resources are excluded. Draft mode uses
an explicitly named draft ZIP and, when publisher inputs are absent,
publisher-confirmation text without inventing legal details. Its readiness report is outside the public ZIP and never claims
verification, submission or publication. The official PNG is preserved inside a
self-contained 512px SVG square; this adds layout padding, no altered brand art
or remote image request. No image-generation dependency is needed.

The documented OpenAI mixed OAuth/CIMD server extension remains intact. The bare
Agent Plugins MCP schema currently rejects that documented `extensions` property;
local checks record this source mismatch and require actual OpenAI portal checks
rather than claiming full external-schema acceptance. Listing fields follow the
fetched OpenAI limits, including the 30-character subtitle and all four public URLs.

`check:submission` performs local package checks and optionally public, read-only
HTTP/MCP probes. It never calls save, private export or deletion. A closed endpoint,
missing walkthrough or publisher inputs produces a pending report and nonzero
exit. The video recorder is explicitly restricted to named local/staging origins,
uses a new disposable guest key, redacts its export textarea, verifies erasure and
cleans up its own records. Browser previews are labelled and cannot stand in for
actual ChatGPT/iOS or production OAuth evidence. Versioned scoring and ownership
boundaries remain unchanged. Learning-format text and the setup skill now offer
neutral practice without paid-training sales or booking prompts.

## Publisher identity

The owner selected individual publishing as Steven Kearney, with support@khimba.ai
for support/privacy. Staging and production configuration expose only these public
contact fields. The public routing layer passes the optional publisher name to
legal/support presentation; both fields are HTML escaped and never inferred from
a visitor's account. Contact publication does not imply OpenAI identity verification,
mailbox-delivery verification or finalized legal/operational arrangements. No
authentication, consent, data retention or protocol metadata changes.

## Production Auth0 tenant promotion

On 21 October the owner replaced the separate-tenant plan with promotion of the
existing EU-2 tenant to Production. Production keeps its own Regular Web
Application, client secret, exact callback and database connection. The production
client cannot use the staging database or development Google connection; the new
database is enabled only for production. Staging Worker storage/secrets and
production D1/KV/session secrets remain separate.

The Auth0 tenant also hosts Leaving Cert Maths staging. Client and database
separation does not provide tenant isolation or restrict a Management API grant
to one database. The owner-approved read:users/delete:users client grant applies across
this tenant. Auth0 confirmed the exact two permissions persisted after reload
on 21 October. Existing owner/scope/version checks remain required, and a compromised
production client credential would have wider provider access. No identity users
are migrated or deleted as part of the environment-tag change. Production email,
reviewer access and actual login/export/erasure remain launch checks, as recorded
in docs/production.md.

### Standalone account presentation (22 October 2026)

`apps/worker/src/account.css` scopes the shared account, consent, support and legal
page design under `.account-site`. The UI build includes it with the shared tokens;
embedded assessment selectors are unaffected. `website.page` owns the responsive
masthead, editorial introduction, content panel and footer. Consent uses the same
panel and explicit permission list. Standalone assessment framing is scoped to
`.assessment.standalone`; host-embedded sizing and theme negotiation are unchanged.
The presentation change preserves form methods, ownership checks, scopes, deletion
confirmation, CSRF headers and data retention disclosures. Auth0-hosted pages are
managed separately: Universal Login branding is tenant-wide, including the
production application and other applications in that tenant.

Verification: `pnpm check:all` passed after the final spacing correction (246
unit/integration tests, 82 desktop/mobile browser tests; 99.64% lines, 97.22%
branches, 98.95% functions, 98.24% statements). Visual review covered desktop/mobile
account connection, consent, privacy, standalone welcome and saved-plan screenshots.
Production version `479116cf-d9c5-4bf7-a40b-2bf60f19eb5f` was deployed on
22 October 2026 and the account page reloaded successfully in Chrome. The owner
subsequently prioritized AI Ireland over Leaving Cert Maths and authorized shared
tenant branding. Auth0 confirmed the published theme was live: cream page
background, green controls, AI Ireland logo, 16px reference type, bold headings,
10px input/button corners and 24px card corners. English login, signup and recovery
request copy now names AI Ireland instead of the technical tenant identifier.
Production login, signup and recovery request pages were visually checked in
Chrome at desktop and 390px widths. Evidence is in
`docs/design/screenshots/account/*live-auth0*.png`. Mobile Chrome emulation is not
a native iOS host test. No credentials, grants or authentication policies changed;
no password reset was submitted for this visual check.

## Deep review: guest persistence and host recovery — 22 October 2026

Two defects were reproduced and corrected during the current review:

- Optional host `setWidgetState` failures could interrupt server saves and context
  updates, or turn a completed guest deletion into a reported failure before local
  recovery was cleared. GuestSession now treats host recovery writes like optional
  browser storage: a failed write leaves the private key usable in memory and does
  not interrupt server operations or local erasure. This cannot guarantee deletion
  of host-managed snapshots when the host rejects writes; host data remains under
  the host's controls, as disclosed. Bridge regressions cover save, export, key
  rotation, deletion and model-context updates with a throwing host writer.
- Linking a result removed its guest row, but a delayed guest save with the same
  request key could recreate it. Migration `0006_guest_transfers.sql` adds a
  minimal owner-hash/request-key transfer marker. Guest removal records that marker
  atomically with row deletion; saves reject retired requests. Other guest keys and
  request keys remain independent. Full guest deletion removes transfer markers
  while retaining the existing key tombstone. Real SQLite tests demonstrate the
  original failure, late-save rejection, transfer-before-save and owner isolation.

Migration 0006 was applied locally and to production before deploying Worker
`9773bf02-f298-4fdf-b1d6-655250274678` on 22 October. Wrangler confirmed no pending
production migrations afterward. No existing assessment payload is changed by
the additive migration. A rollback of the Worker leaves the extra table harmless,
but reintroduces the late-save behavior.

The current review gate passed: `pnpm check:all`, 248 unit/integration tests and
82 desktop/mobile browser tests. GuestSession and D1GuestStore both have 100% of
all four coverage metrics. This verifies these fixes, not completion of the
repository-wide review; remaining areas require further inspection.

### Consistent logo — 22 October 2026

The official PNG is now owned by `apps/shared/ai-ireland-logo.png`; duplicate UI
and Worker copies were removed. The build publishes that file at
`/brand/ai-ireland.png`, and React embeds the same asset for the standalone header
throughout the assessment. Account, consent, legal and support pages replace the
decorative star wordmark with that original logo. Account-page CSP allows only
same-origin images. The embedded component continues to let the host display app
identity. Auth0 already references the canonical public image. The packaged icon's
embedded PNG and the deployed image were verified byte-identical to the shared
file (SHA-256 `bdb48ab6258d9e978fb331d49d4b41173ba03a57158e06920308cb6782d6a434`).

`pnpm check:all` passed with 248 unit/integration and 82 browser tests before the
production deployment above. Live Chrome checks confirmed account/consent image
loading and a persistent assessment logo through the first step. The 390px visual
evidence is `docs/design/screenshots/account/mobile-live-assessment-logo.png`;
desktop account/consent screenshots are stored alongside it. Public health,
account, privacy, terms and support routes returned 200 after deployment. This
does not claim an updated OpenAI directory listing or native iOS host validation.

### Question review and versioned checking safeguard — 22 October 2026

The review reproduced a v1 result of Leading with checking=0 and every other
answer=3. New assessments default to `2026-10-v2`, which requires checking >=2
as well as the existing safety, completeness and average thresholds for Leading.
Question wording and answer anchors are unchanged in this revision. This remains
a directional self-assessment, not validated evidence of expertise.

Both versions remain accepted. Explicit historical requests, native signed
continuations, rendering, context removal and restarting an existing draft retain
that draft's version. A new welcome-screen assessment receives the server's current
version. Saving, retrying and exporting v1 records preserve their historical result;
no stored payload is rewritten and no database migration is required. The UI derives
the draft version from its questionnaire instead of assuming the bundled constant.
A mounted old component may need reopening to accept the newer schema.

Explanations, examples and follow-up prompts were confirmed to exist in the current
inline “Need a hint?” control; no duplicate help UI was introduced. Broader wording
recommendations (one concept per question, beginner-friendly anchors, and company
size neutrality) remain a separate content revision requiring usability review.

Local verification passed `pnpm check:all`: 259 unit/integration tests and 82
Chromium desktop/mobile browser cases, strict lint/types, architecture checks,
policy probes and production builds. All per-file coverage floors passed
(99.70% lines, 97.29% branches, 98.95% functions, 98.29% statements overall).
Regression cases cover the checking threshold, version consistency, old-record
reads/exports/idempotent retries, MCP replay and context removal/restart. This
rubric revision has not been deployed or verified in native ChatGPT iOS.

### Deep review: recommendations and archive media — 22 October 2026

The current v2 result now derives opportunity and learning-topic labels from its
selected actions. Previously a respondent with established skills could receive
“Try one small task” as a topic while the matching action was “Improve a familiar
workflow.” V1 replay keeps its historical labels and stored results remain intact.

The content sanitizer now resolves audio sources only when an explicit nonblank
HTTP(S) URL exists, upgrades media URLs to HTTPS to match archive CSP, removes
unusable source/player elements, and retains same-origin recording links. Empty
media attributes no longer become the article URL. The checked-in snapshot has
121 audio elements with nested sources: their parent previously acquired a bogus
article-page `src`, taking precedence over the playable child source. Regression
fixtures reproduce nested audio, same-origin video, empty input and HTTP media.

Content refresh downloads and validates all collections against the shared public
contracts, checks pagination/counts/unique IDs and completes the additional-content
audit before touching the active snapshot. A complete staged directory replaces
it using same-filesystem renames. If installation fails, the previous directory
is restored; if restoration also fails, the backup is retained and its path is
reported. This is a recoverable directory swap, not a claim of an uninterrupted
atomic exchange: concurrent builds should not run during content refresh. A hard
process interruption can leave `.wordpress-sync-*` recovery directories; inspect
`previous` before removing one. Tests run the actual script with synthetic network
responses and filesystem failures in temporary directories, including successful
initial installation and backup retention. No live content refresh was performed.

Local verification passed `pnpm check:all`: 269 unit/integration tests and 82
Chromium desktop/mobile cases. Coverage is 99.70% lines, 97.36% branches, 98.95%
functions and 98.30% statements, with every per-file floor intact. A separate
check of all generated archive pages confirmed that the 121 affected players
retain their HTTPS child sources and no longer acquire a parent article-page URL.
This validates generated markup, not third-party audio availability or playback.
The new v2 scoring/topic changes and archive media fixes await deployment.

### Linux mobile follow-up

Linux CI run 39804772437 tested commit `5cfe806`: the static/coverage/build gates
passed, but the mobile stable-sizing case failed consistently by 28.578125px on
the personal access question (81 other browser cases passed). The standalone
outer card and inner step both applied padding, narrowing the text column enough
for the Linux font metrics to expand that question. The standalone step now uses
the existing outer card's padding, with no second border or inset. Embedded styles,
font sizes, touch targets and the 2px stability assertion are unchanged. The
correction requires a new successful Linux run before production deployment.

The corrected layout passed the full local `pnpm check:all` gate again: 269
unit/integration tests and 82 browser cases, including unchanged sizing, narrow
width, magnification and embedded geometry checks. Linux CI 39807207031 passed
commit `88d913a` with the same gate and both additional WebKit cases. Local Chrome
at 390px confirmed identical first/fifth question heights of 627.59375px and
readable choices; evidence is
`docs/design/screenshots/account/mobile-question-width-review.png`.

Production version `cbf302ad-681d-40f3-9f10-a630ee88ab8b` now includes these review
fixes, superseding the earlier pending-deployment notes above. Live default-v2,
explicit-v1, checking safeguard, recommendation-topic and archive markup probes
passed on 22 October. See production evidence for rollback compatibility and the
failed fresh-bookmark query. This does not establish native iOS presentation,
third-party audio playback or usability validation of the questionnaire wording.

## Code and architecture completion audit — 22 October 2026

This audit covers the repository's implementation and build/release tooling:
contracts, domain, application, adapters, Worker routes/storage/authentication,
React state/bridge/privacy flows, public website/importer, configuration, quality
gates and supporting evidence. It follows the earlier review sections rather
than treating passing tests alone as a code review. The current inventory has
80 handwritten production TypeScript/TSX files; all 80 have coverage entries.
Generated assets are rebuilt from their reviewed sources.

| Requirement                                                   | Inspected evidence and outcome                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Strict types, lint, formatting and production builds          | Root scripts run strict project-specific TypeScript, typed zero-warning ESLint, Prettier and both generated builds. `tsconfig.base.json`, `scripts/typecheck.mjs` and ESLint configuration retain the required checks; no production exception was added.                                                                                                                                                                      |
| Architectural boundaries and deterministic domain             | Dependency-cruiser enforces layer allowlists, cycles and public exports. Negative policy fixtures demonstrate rejection of invalid imports, impure domain globals, unsafe casts and invalid typed tool calls. Domain scoring accepts explicit versioned data and uses no time, storage or network.                                                                                                                             |
| Coverage includes untested production files                   | `vitest.config.ts` includes all handwritten production sources. Coverage inventory matches all 80 files, with no omitted file. Floors remain 80% for all four metrics and 95% lines/branches for scoring, contracts and authorization/privacy modules. The final audit added missing 95% configuration entries for account storage, preference tools and request routing; their measured coverage already exceeded that floor. |
| Validated inputs and authoritative results                    | Shared strict schemas validate tool, route, persistence, render and continuation inputs. Domain and MCP regressions cover invalid/mixed versions, reordered/duplicate questions, forged results and historical replay. Saved results are recomputed server-side.                                                                                                                                                               |
| Complete guest results, transient drafts and private recovery | Browser completion/reload/export/delete tests exercise actual local Worker storage. SQL tests cover hashed recovery keys, owner isolation, retry safety, deletion tombstones and transfer markers. Host-writer failures cannot interrupt server work. Sign-in alone does not save unfinished answers.                                                                                                                          |
| Ownership, scopes and stale-session rejection                 | Application authorization and SQL version predicates are both inspected. OAuth lifecycle tests exercise real provider code, scoped calls, owner isolation, stale authorization codes/refresh tokens and writes arriving after deletion.                                                                                                                                                                                        |
| Export and permanent deletion                                 | Exports paginate beyond the history limit and recheck active ownership. Typed confirmation is contract-enforced. Durable cleanup retries identity/grant failures and preserves new grants; tests cover partial failure, concurrent requests and more than one page of jobs. Live disposable-account evidence is recorded separately in production documentation.                                                               |
| MCP and text-only usefulness                                  | Transport integration tests inspect actual descriptors, schemas, scoped security, render-only UI linkage, resource aliases and equivalent text/structured results. The UI uses the standard MCP Apps bridge; optional host capabilities do not gate core assessment completion. No protocol metadata changed in this final audit.                                                                                              |
| Privacy and logging                                           | Production invocation logging is disabled. Metrics contain finite categories, not answers, identifiers or recovery keys. Export payloads and guest keys use private transport/state paths. Public privacy text discloses retained revocation markers, recovery history and host/provider boundaries.                                                                                                                           |
| UI behaviour and accessibility                                | Desktop/mobile tests cover both tracks and themes, keyboard/axe checks, retries, context removal, delayed host replay, reduced motion, narrow widths, zoom and stable navigation geometry. Current runtime also passed Linux WebKit. Native ChatGPT iOS remains a distinct host check.                                                                                                                                         |
| Website/import integrity                                      | Sanitization and build tests cover safe markup/URLs, snapshot counts/checksums and archive routes. Refresh subprocess tests reproduce network, pagination and filesystem failures and retained backups. All 121 affected audio players were checked in generated output; a deployed example was checked in browser DOM.                                                                                                        |
| Release claims and compatibility                              | Runtime commit `88d913a` passed Linux run 39807207031 and is deployed as `cbf302ad-681d-40f3-9f10-a630ee88ab8b`, confirmed at 100% traffic. Later evidence and coverage-floor changes do not change the deployed runtime. V1 records remain readable; rollback must preserve v2 support. The failed fresh-bookmark query is disclosed.                                                                                         |

Confirmed findings from this review are resolved: optional host recovery exceptions,
late guest-save resurrection after account transfer, inconsistent branding,
Leading without checking evidence, mismatched recommendation topics, nested audio
source corruption, partial content-refresh installation, Linux mobile double
padding and the missing strict coverage floors. Regression evidence accompanies
the behavioural fixes; branding/layout additionally have rendered screenshots.

The question-wording proposals are product improvements for a future versioned
content revision, not evidence that a validated questionnaire or benchmark exists.
Human comprehension testing, native-host acceptance, directory submission,
external alert configuration, a restore rehearsal and full provider-account
verification remain explicitly separate operational/product deliverables in their
runbooks. Completion of this code review does not mark those checks complete or
claim that all possible defects have been eliminated.

Final local verification after tightening the coverage floors: `pnpm check:all`
passed with 269 unit/integration tests and 82 browser cases. Coverage remained
99.70% lines, 97.36% branches, 98.95% functions and 98.30% statements. No runtime
source changed after the verified production release; the final changes are
stricter test configuration and this audit record.
