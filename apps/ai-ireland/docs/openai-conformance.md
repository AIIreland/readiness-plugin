# OpenAI conformance evidence

## AI Ireland production target

Use [the cutover guide](ai-ireland-cutover.md) for https://mcp.aiireland.ie/mcp. Keep the existing service active until verification succeeds. The previous deployment evidence below applies only to Khimba.

## Assessment launch — 14 December 2026

A ChatGPT Business screenshot showed a selected AI Ireland Dev mention followed by Plugin Management and Chrome, with no visible assessment call. Both public MCP endpoints listed assessment tools. In a separate Codex session the connected development renderer returned a welcome view even though a directory search did not surface AI Ireland. This does not establish tool availability in the affected workspace.

Following [OpenAI’s metadata guidance](https://developers.openai.com/apps-sdk/guides/optimize-metadata/), the illustrated renderer owns the start title and the native forms tool has a narrower title. The guest review prompt is “start the assessment”. The local MCP test checks discovery and direct welcome delivery. Host selection remains unverified. After rollout, [refresh the workspace tools](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) and test in a new ChatGPT web conversation with AI Ireland selected. Record the first tool, welcome arguments and whether the Personal and Company choices appear without opening a website.

## Prepared production origin — 19 October 2026

The October configuration targeted `https://aiireland.khimba.ai` for the public
origin and the component origin unique to AI Ireland. Staging retains its
workers.dev origin. The [official OpenAI reference](https://developers.openai.com/plugins/reference)
was rechecked on 19 October: resource `_meta.ui.domain` declares the dedicated
component origin, and `openai/widgetDomain` remains its compatibility alias.
Both fields still derive from `UI_ORIGIN`; bridge, CSP, tool visibility and
ownership behavior are unchanged.

Production is being provisioned without public ingress while its separate Auth0
configuration and publisher details are completed. Actual ChatGPT/Codex component
loading, guest recovery, authenticated linking and directory review on the new
origin remain pending. See [production preparation](production.md).

## Loading failure narration — 17 October 2026

A new user photograph shows “Couldn't open Show AI Ireland screen” followed by directions to an unavailable panel. A fresh desktop ChatGPT test reproduces the loading failure and incorrect success narration. Retry loads the illustrated welcome; selecting a track then reports a recoverable question-loading failure. This is not a working end-to-end host assessment.

The official [reference](https://developers.openai.com/plugins/reference) and [troubleshooting guidance](https://developers.openai.com/plugins/deploy/troubleshooting) were rechecked before changing metadata. The render tool now uses the documented invocation-status fields to say “Preparing assessment” and “Assessment prepared.” Its description and additional text result distinguish preparation from confirmed visibility and give a concrete browser fallback, one host Retry and the text-question route. The original JSON text block and structured view remain intact. Packaged skills repeat the recovery instructions. These are model-facing guidance, not a component-loaded acknowledgement or proof the model will follow every instruction. No scopes, CSP, display modes or persistence behavior change.

The initial GitHub Actions run failed: seven browser cases failed and two required retries. Local success does not establish CI or native iOS success. The native first-load issue and separate track-selection failure remain unresolved; no host fix or directory readiness is claimed.

Reviewed against official documentation on 2026-10-16, with UI guidance and the reference rechecked on 2026-10-17 for motion changes. This matrix records implementation evidence and remaining live review work; it is not a certification or an approval guarantee. Recheck all linked requirements before submission.

| Requirement                                                                              | Implementation and evidence                                                                                                                                                                                 | Remaining release evidence                                                                                               |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [Small, focused native UI](https://developers.openai.com/plugins/concepts/ui-guidelines) | System typography/colors, restrained card, inline first, no tabs/nested scrolling/duplicated composer; UI and Playwright tests                                                                              | Inspect in actual ChatGPT desktop/mobile, dark/light mode and large text                                                 |
| [Accessible UI](https://developers.openai.com/plugins/concepts/ui-guidelines)            | Labels, focus movement, keyboard access, responsive layout and axe checks on desktop/mobile                                                                                                                 | Manual screen-reader review and human comprehension                                                                      |
| [Standard MCP Apps bridge](https://developers.openai.com/plugins/build/chatgpt-ui)       | Official SDK initialization, tool-result events, tools/call, model context, host style variables; bridge unit tests                                                                                         | Actual ChatGPT initialization, approval timing and reconnect                                                             |
| [Separate data and rendering](https://developers.openai.com/plugins/build/chatgpt-ui)    | get/evaluate tools return data; render tool alone links resource; MCP integration tests                                                                                                                     | Observe host tool sequencing and no unnecessary remounts                                                                 |
| [Text-only capability](https://developers.openai.com/plugins/build/mcp-server)           | Every data tool returns text and matching structured output                                                                                                                                                 | Run headless workflow in Codex                                                                                           |
| [UI resource metadata](https://developers.openai.com/plugins/reference)                  | Versioned URI, SDK MIME constant, dedicated-origin config, narrow empty CSP lists, current display-mode object and initialization capabilities                                                              | Replace example UI domain and inspect production sandbox CSP                                                             |
| [Tool schemas and annotations](https://developers.openai.com/plugins/reference)          | Strict input/output schemas; explicit read/destructive/open-world hints; Top-level OAuth schemes and matching metadata mirrors, challenges with error descriptions and scopes; app-only categorical metrics | Confirm actual ChatGPT/Codex account linking and scope escalation                                                        |
| [OAuth](https://developers.openai.com/plugins/build/auth)                                | Established IdP, Cloudflare provider, PKCE, consent, discovery, resource validation, RS256 issuer/audience/nonce checks, scoped ownership; auth/application tests; live staging Google website login        | Exercise actual ChatGPT/Codex linking, email/password and private account operations; verify expired/revoked tokens live |
| [Privacy](https://developers.openai.com/plugins/plugin-guidelines)                       | Explicit save; complete guests; bounded inputs; no full chat/recordings; no answer logging; deletion and retention copy                                                                                     | Publisher details, provider agreements, actual retention and recovery operations                                         |
| [Commerce](https://developers.openai.com/plugins/plugin-guidelines)                      | Generic learning topics/formats; no price/checkout/booking/lead transfer or sales link inside plugin                                                                                                        | Review listing and final copy for prohibited digital-service upselling                                                   |
| [Submission](https://developers.openai.com/plugins/deploy/submission)                    | Portable ZIP generator, mixed auth declaration, five positive/three negative cases, domain-challenge route                                                                                                  | Real HTTPS domains, publisher verification, reviewer credentials, video, host evidence and portal review                 |

The app uses feature detection for optional host state persistence and model-context capabilities. Unsupported or rejected context updates do not block assessment progress. Users retain answers while the widget remains mounted; recovery after a reload depends on host state support or explicit account saves. Composer dictation is a host feature, and no product claim of voice support is made before surface testing. The app does not request microphone permissions.

The UI guidance was rechecked on 2026-10-16 for the complete illustrated questionnaire. Eight original emerald/ivory artworks accompany the personal/company image buttons, confidence controls, all six question topics, optional task entry and new/saved results. The alpha-preserving WebP files total 272,926 bytes before base64 encoding and are embedded as data URLs, with no external image requests or CSP domain expansion. Native track buttons derive their accessible names from their complete visible text; decorative images use empty alt text. Confidence buttons include both rating and meaning in their accessible names, and endpoint captions remain attached when the grid wraps. Answer cards use text and a selection check without score-like number badges. Typography, text and surfaces retain system styles. Selected answers include a checkmark as well as colour, and forced-colour mode retains a visible selection border. Playwright verifies image decoding and activation, and checks every personal/company confidence, question, task and result screen with axe in light/dark themes on desktop/mobile. The questionnaire also passes 320px layout and 200% CSS magnification without horizontal overflow. These browser tests are not evidence of native iOS or actual ChatGPT host rendering. [Artwork provenance](design/artwork.md) and the [independent AI UI/UX review](design/ui-ux-review.md) record the design work.

The app declares inline-only support in standard MCP Apps initialization and the ChatGPT resource metadata. Starting, restoring and expanding/collapsing complete plans stay in the existing card. Plan expansion is local state, independent of host display-mode notifications. There is no display-request bridge method and no app code asks for fullscreen, PiP or a modal. Change assessment returns to the image choices while retaining per-track answers and unfinished optional task text in transient UI memory. The actual host's navigation, image CSP behavior, inline-only adoption and native accessibility still require live validation.

The official [data/render separation guidance](https://developers.openai.com/plugins/build/chatgpt-ui) was rechecked for consistent MCP screens. The single `render_assessment` tool now handles assessment questions/results, saved history, saved records and successful-action receipts through `ui://ai-ireland/assessment-v7.html`. Only this renderer links the resource. Its object output is `{ view }`, matching its schema; the bridge retains support for legacy bare assessment results. Data tools remain text-capable, and authenticated account tools still enforce ownership/scopes before returning private records. The renderer validates prepared data without fetching it or performing mutations. Tool descriptions direct visual flows to this component and require successful data operations before receipts. The host ultimately controls tool selection and surrounding conversation UI. Shared CSS also styles linked app account, legal and support pages and the consent form; the public marketing website has separate server-rendered styles that never enter the component; Auth0/Google-managed pages are outside this styling. Browser tests exercise MCP screens and linked account pages in light/dark themes on desktop/mobile, using synthetic identities and a simulated MCP Apps host. Unit tests verify shared-style injection into consent HTML while retaining provider headers and escaping client metadata. Live host selection/rendering remains pending.

Do not mark pending cells complete based on local mocks. Local regression tests additionally exercise real OAuth provider registration/token exchange with SQLite, partial grant-revocation failures, stale session/code/refresh denial, scheduled cleanup, fresh reconnection, per-track save identity and host-supplied draft recovery. These use local test identities and a simulated host. Actual directory approval, external provider configuration, participant timing and screen-reader outcomes require their own evidence.

## Staging endpoint evidence

On 2026-10-16, the [Cloudflare staging deployment](staging.md) passed public HTTPS health, OAuth discovery, MCP initialization, nine-tool discovery, both guest assessment tracks, rendering-data and UI-resource checks. Anonymous private access was denied with an OAuth challenge. Chrome displayed the standalone preview and completed the live Google website sign-in flow through Auth0 to the authenticated account page. A remote D1 query confirmed zero saved assessments after account connection. Google currently uses Auth0 development keys; publisher-owned keys are required before production or real-user traffic. The official [authentication guide](https://developers.openai.com/plugins/build/auth), [connection guide](https://developers.openai.com/plugins/deploy/connect-chatgpt) and [quickstart](https://developers.openai.com/plugins/quickstart) were rechecked. Actual ChatGPT/Codex host rendering and account linking, email/password login, saved-account operations, production domains and submission evidence remain pending.

## Native extensions added

Rechecked the official [extension guide](https://developers.openai.com/plugins/build/extensions), [plugin packaging/onboarding guide](https://developers.openai.com/plugins/build/plugins), and the [OpenAI extension SDK](https://github.com/openai/mcp-extensions) on 2026-10-16 before these protocol changes.

- **Image-choice forms:** `assess_readiness` uses the SDK's `requestFormInput`, MRTR and extended requested-schema metadata, including `x-openai-thumbnail` on the two initial choices. Every response is explicit and validated. Six readiness questions and optional confidence checks follow, with cancel/decline support. Signed state expires, is identity/version bound, and is never stored by AI Ireland. Transport tests exercise both tracks, skipped answers, tampering, expiry, binding and older-host fallback. Thumbnails use fixed public HTTPS routes for the same original artwork; embedded resource CSP stays unchanged. The tool returns useful text and complete structured results; `render_assessment` remains the only tool with a UI resource link.
- **Onboarding:** the portable package includes `skills/setup/SKILL.md` and the exact `extensions.com.openai.onboardingSkill` path. The setup skill validates with Skill Creator's validator. ZIP tests check path/content preservation and archive replacement. The workflow explains full guest access, optional accounts, explicit saves and optional training after results. Package validation does not establish that ChatGPT has installed or executed it.
- **Settings:** `openai/settings` is advertised in standard extension and experimental capability maps with read/update tool names. Returned schema/layout/effective values validate against the SDK schemas. Strict partial updates preserve omitted values, require account scope/ownership, and persist only two preferences. SQL tests verify defaults without writes, owner isolation, deletion and stale-write rejection. Guest native forms use defaults without requiring account connection. Settings remain accessible through text tools when the host has no native settings panel.

**Pending native host evidence:** real plugin ZIP installation and onboarding on fresh/existing chats; host-owned image-choice layout and thumbnail delivery; native settings read/update, OAuth approval/reconnection and unsupported-surface behavior; desktop and iOS availability/accessibility. Direct protocol checks and simulated hosts cannot establish these. The host controls native form styling and extension availability. No native voice/video capture, directory acceptance or production release is claimed.

The [authentication guide](https://developers.openai.com/plugins/build/auth) was additionally rechecked on 2026-10-17: the native assessment declares both noauth and optional OAuth assessments:read, allowing linked preferences while retaining full anonymous access. Private settings tools continue to require their read/write scopes. Host approval and connection selection remain live checks.

## Memory-informed personalisation — 2026-10-17

Rechecked official [MCP tool data flow](https://developers.openai.com/plugins/build/mcp-server), [plugin data-collection requirements](https://developers.openai.com/plugins/plugin-guidelines), [memory controls](https://learn.chatgpt.com/docs/customization/memories) and [native form extensions](https://developers.openai.com/plugins/build/extensions) before modifying inputs and instructions. Relevant context can be proposed by the host, but the MCP server has no memory-store API and does not request protected context or memory exports. The implementation never promises host memory availability.

The small professional summary requires user confirmation in the conversation before transfer. Inputs reject unknown demographic/contact/history fields and unconfirmed summaries, with bounded text and basic restricted-pattern checks. The native chooser separately displays the summary and permits general questions; the illustrated component exposes review/removal. The six dimensions, anchors and scoring remain unchanged. Text clients receive the same contextual question examples and optional clarification prompts. Guests get complete results without persistence, memory or accounts. Explicit saved assessments include their confirmed context with disclosure; deletion and owner isolation use the existing account safeguards. Context is excluded from categorical metrics.

Evidence includes domain invariance tests across workflows/tracks/styles, real SQLite explicit-save/deletion/ownership checks, transport tests for context round-trips and native opt-out/fallback, and browser tests for escaped text, review/removal, progress preservation and accessibility. Conversational confirmation remains a host responsibility; a schema flag is not proof of user consent. Test actual memory-enabled/disabled chats, stale memories, company/personal context distinctions, refusal/correction and minimum-data sharing before marking host compliance complete. Do not infer native iOS rendering or directory approval from these tests.

## Component motion — 2026-10-17

Rechecked the official [UI guidelines](https://developers.openai.com/plugins/concepts/ui-guidelines) and [resource reference](https://developers.openai.com/plugins/reference). The v6 component adds short, finite CSS entrances, progress growth, selection feedback and staggered action cards. Text stays at full opacity; there are no looping effects, new dependencies, network requests or CSP changes. Reduced-motion preferences disable all animation/transitions, and hover movement requires a fine pointer. Durations are a local design choice, not a claimed OpenAI requirement. Desktop/mobile browser checks verify finite animation, full opacity, focus, preference changes, retained answers/task text and no horizontal overflow. Existing accessibility checks continue to cover the questionnaire. Actual ChatGPT desktop/iOS animation and host preference propagation remain pending; native form styling belongs to the host.

The full quality gate passes 126 unit/integration and 34 browser tests. Staging version `9eda0582-1f6f-4fc8-8b58-779b69541526` directly serves HTML identical to the generated build and v6 resource, with the twelve-tool contract and empty CSP lists preserved. These endpoint checks do not establish actual ChatGPT animation or preference propagation. See [staging evidence](staging.md).

## Illustrated assessment default — 2026-10-17

Rechecked official [data/render separation](https://developers.openai.com/plugins/build/chatgpt-ui) and [server instructions/tool guidance](https://developers.openai.com/plugins/build/mcp-server). `assess_readiness` now defaults to illustrated presentation and returns a ready welcome view, including any confirmed professional context, even on native-form-capable hosts. It opens no native elicitation and reads no account preferences by default. `render_assessment` remains the only resource-linked tool; all data tools retain text output. Explicit `presentation: native` retains capability detection and stateless forms. Previously signed native continuations can finish without the new argument; unsigned responses still fail. The host controls whether it follows the tool sequence, so this implementation does not guarantee a particular client render.

Server instructions and both packaged skills direct questions/results into the illustrated component. Explicit answers already supplied in conversation are rendered as a partial assessment and resume at the first unanswered question, including without personalisation. The v7 resource includes that resume behavior and the existing images/motion. Transport regression tests cover the default on capable/older hosts, context retention, renderer handoff, explicit native selection, old continuations and no account access/mutations. Desktop/mobile simulated-host checks use the real local MCP start/render responses and verify decoded chooser/question images and preserved progress. Actual ChatGPT/iOS routing after connection refresh and packaged-skill installation remain pending.

Staging version `a46ef981-92a8-44be-a27c-145c4ce2f81e` passes direct checks for the default on capable/older hosts, renderer handoff, explicit native selection and signed continuation without the new argument. The v7 resource equals the deployed preview/generated build and preserves empty CSP lists. The full gate passes 127 unit/integration tests and 36 browser tests. See [staging evidence](staging.md); actual ChatGPT/iOS routing remains pending.

## Actual ChatGPT desktop rendering evidence — 2026-10-17

Following the official [metadata refresh procedure](https://developers.openai.com/plugins/deploy/connect-chatgpt), an existing Chrome development connection to the staging MCP endpoint was refreshed. A new plugin-mentioned chat invoked the renderer. Its first open failed with **Couldn’t display AIIreland**; retry loaded the illustrated component. The live viewer showed both chooser artworks and question two's topic illustration. Personal-track navigation through confidence and question one stayed in the same app, with no generated follow-up user message. The native preference fields also appeared after refresh; no setting was changed and no assessment was saved or deleted. See [the scoped staging record](staging.md).

The same refresh and guest navigation path was subsequently completed in the separate account the user identified as their iPhone account, with the active identity verified in Chrome. That connection displayed the staging endpoint and native preference fields after refresh. Its fresh chat also required **Try again** after an initial component load failure, then displayed both chooser images and question two's illustration with in-component navigation. No assessment save, deletion or preference update was requested. The account/connection mismatch is reconciled; direct iOS rendering remains unverified.

This is actual desktop host evidence for a limited path, supplementing the simulated-host tests. Initial-load reliability and the older eight-tool catalog still exposed to the development conversation remain unresolved. Do not treat these desktop checks as iOS validation, full account-lifecycle validation, publisher approval or directory acceptance.

## iOS loading investigation — 2026-10-17

After refreshing the connection on the account identified by the user, new user-supplied iOS screenshots still show an empty grey app area followed by conversational assessment controls without artwork. Refresh alone did not resolve the reported failure. The screenshots do not expose the resource response, bridge traffic or iOS console, so its root cause remains unproven.

Opening the matching conversation in Chrome showed the same generated question forms and failed component loads. Its app invocation used the older title **Show readiness assessment**, while the refreshed desktop conversation used **Show AI Ireland screen**. This is evidence of older tool presentation metadata in that conversation, but it does not expose the exact cached resource URI. The server previously registered only its newest versioned resource. It now retains the unversioned assessment address and v1–v7 as aliases for the current component, preserving each requested URI. Transport tests read every retained address and compare its HTML, MIME type and metadata with v8.

Rechecked the official [UI metadata reference](https://developers.openai.com/plugins/reference), [UI implementation guide](https://developers.openai.com/plugins/build/chatgpt-ui) and [troubleshooting guide](https://developers.openai.com/plugins/deploy/troubleshooting) before adding documented compatibility aliases. The v8 renderer publishes `openai/outputTemplate` alongside the standard UI URI; resource metadata mirrors domain, border and empty CSP fields through their ChatGPT aliases. The widget description discourages duplicate forms and warns that tool success is not proof of loading. The bridge remains standard MCP Apps. Transport tests check the renderer-only alias and matching resource metadata. These are compatibility changes, not a verified fix for the iOS failure. First-load reliability, direct iOS rendering and the cause of the reported empty area remain open host checks.

Staging version `480cdea5-79d4-47ae-bc45-94699b3f5be4` passed direct HTTPS checks for all nine retained/current resource addresses, equivalent metadata, identical generated/preview HTML and the illustrated guest start/render sequence. The full quality gate passed 139 unit/integration tests and 40 browser tests with every per-file coverage floor intact. The user's identified ChatGPT connection completed a post-deployment refresh. See [staging evidence](staging.md). These checks do not establish that the iOS component now loads.

The fresh desktop host check after this refresh still failed on first open with the current renderer title, then displayed both chooser illustrations after **Try again**. Therefore older tool metadata is not a sufficient explanation for the loading failure, and the compatibility update is not a confirmed remedy. The surrounding response also failed to load; available logs did not establish a component-specific cause. Initial-load reliability and actual iOS rendering remain unresolved. No assessment or preference mutation was requested.

## Public website archive — 2026-10-17

The public editorial website and WordPress content snapshot are separate from the MCP resource. Their generated static HTML, media policy and anonymous search do not add scripts, origins, persistence or protocol metadata to the embedded assessment. The website content pipeline does not access guest answers, private account records or ChatGPT conversation data. Source-page forms/checkout remain outbound links. This work does not resolve or claim host-side loading reliability; see the existing compatibility investigation and [website provenance](design/website.md).

## Loading isolation and direct welcome startup — 17 October 2026

The [loading investigation](debugging/ios-widget-loading.md) records controlled SDK-only and dependency-free probes, dedicated/default sandbox origins, and two-tool/render-only startup. Every first-open probe failed in desktop ChatGPT; retries that were tested completed the handshake. DevTools recorded a 20.01-second stalled sandbox navigation before app HTML loaded. This narrows the reproduced failure to the host/browser loading path but does not prove its internal cause or iOS equivalence.

New illustrated assessments now call `render_assessment` directly with the welcome view as the first and only tool in the turn. Confirmed context remains optional in `view.context`; the mounted component fetches questions after track selection. This removes an unnecessary welcome data call and follows the iOS workaround suggested in the linked support response while retaining the official separation of data and render tools. It is not a confirmed fix: the render-only desktop probe also failed. Dedicated origins, empty CSP allowlists, compatibility aliases and the standard production bridge remain intact.

The embedded browser case now enforces a restrictive CSP and sandbox while verifying actual image decoding. A separate WebKit project is included in CI. The local WebKit binary crashes before page creation, so its application checks and native iOS checks remain pending. See the investigation for the evidence and reproduction fixture.

## Earlier iOS display-mode follow-up — 17 October 2026

This section records the earlier partial fix. The inline-only change below supersedes its complete-plan fullscreen behavior.

New user screenshots at 12:34 show both welcome illustrations and the confidence illustration rendered in the native iOS app. This supersedes the blanket “iOS rendering unverified” statement for those two screens only. Initial-load reliability, remaining screens and account operations are still unverified there.

The fullscreen screenshot also shows a host conversation sheet covering part of the assessment. Source inspection found automatic fullscreen requests on track selection and incoming unfinished views. Both were removed; only explicit complete-plan expansion requests a display change. This follows the official [UI implementation guidance](https://developers.openai.com/plugins/build/chatgpt-ui) to begin inline and request more space when needed. The [UI guidelines](https://developers.openai.com/plugins/concepts/ui-guidelines) describe the fullscreen composer/chat sheet as host UI. The exact triggering sequence in the user's session cannot be established from a screenshot. No protocol metadata or declared display capabilities changed. Unit and simulated-host tests assert that start/resume do not request fullscreen, while existing explicit expansion checks remain.

See the [UI review](design/ui-ux-review.md) for mobile layout changes and the pending fresh iOS check.

## Client context and adaptive UI — 17 October 2026

Rechecked the official [UI reference](https://developers.openai.com/plugins/reference) and [plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines) before extending metadata use. The server treats optional user-agent/location context as untrusted hints; location is not used because the assessment does not require it. Diagnostic information is carried in request metadata rather than added to model-visible tool argument schemas. Unknown identifiers, personal details and arbitrary fields are dropped. The standard MCP Apps bridge remains the transport.

UI-initiated calls forward a bounded client environment; all twelve tools derive a compatibility policy through their shared registration helper. The renderer remains the only tool with a UI resource link. Result compatibility metadata is hidden from the model, does not change structured output schemas, and preserves authorization challenges and native continuation results. UI behavior uses capabilities and available space, with safe-area padding and touch affordances. User agents never establish the host surface, authorization or assessment readiness. English UI content remains labelled English for unsupported languages.

Tests cover absent/malformed metadata, forbidden-field stripping, protocol/UI identity separation, compatibility policies, hidden result metadata, preview headers, preserved authorization errors and failures of optional metrics. Detailed client context is transient; metrics, when configured, contain only coarse categories and feature flags. The privacy page describes this processing. Live iOS metadata availability and forwarding of custom request metadata by ChatGPT remain host checks, not assumptions.

The final `pnpm check:all` passes 150 unit/integration tests and 44 browser tests, with 99.62% lines, 97.71% branches, 98.60% statements and 98.82% functions overall. Every per-file gate is intact. The embedded browser case verifies actual custom request metadata forwarding through the SDK and application of the hidden returned policy. Browser evidence is Chromium desktop/mobile; the existing native iOS and local WebKit limitations remain.

## Cached component correction — 17 October 2026

The user's 13:22 screenshots from ChatGPT iOS 1.2026.272 show the old confidence title/helper and two-column mobile welcome after server deployment. Those visible strings identify an earlier component bundle. We had changed the bundle without changing v8's resource URI. The official [UI implementation guide](https://developers.openai.com/plugins/build/chatgpt-ui) explicitly treats the URI as a cache key; the [review requirements](https://developers.openai.com/plugins/deploy/app-review) also document that contents at an existing URI may remain cached for up to an hour. A successful server deployment did not establish client adoption. This corrects that omission; screenshots alone do not prove the host's internal cache state.

Current renderer descriptors use `ui://ai-ireland/assessment-<full SHA-256 of HTML>.html`, with the same value in standard and compatibility metadata. All HTML, JavaScript, CSS and embedded images participate in the hash. Identical bundles retain their URI; changed bundles automatically receive a different URI. Unversioned and v1–v8 addresses remain valid aliases for older descriptors. Existing mounted/cached components cannot be forcibly replaced by this server change. Refresh the development connection and open a fresh assessment to adopt the new descriptor. Public directory scan/review/publication remains a separate gate.

Transport tests verify stable keys for identical bundles, different keys for changed bundles, the newly linked resource, renderer-only links and retained v8 reads. `pnpm check:all` passes 151 unit/integration and 44 browser tests with every per-file floor intact. Native iOS rendering after this correction remains a device check; the prior screenshots verify the older bundle only.

## Responsive question flow — 17 October 2026

Local answers and confidence choices advance before optional host state acknowledgement. The standard `updateModelContext` method and its existing capability check remain intact. The bridge serializes requests and coalesces unsent snapshots to the latest full assessment/result; widget recovery state is updated on every commit. Missing, delayed or rejected model-context acknowledgements do not block local answering, back navigation or result evaluation. Actual data requests and explicit persistence still await their server responses.

The current component animates only the keyed question content with a finite, full-opacity 180ms horizontal entrance of 6px; Back reverses direction. The frame and navigation remain fixed, and progress colours transition without scaling. Reduced-motion settings disable these effects, including mid-flow changes. These distances and timings are local design choices. Tests hold context acknowledgements through an entire assessment and then verify delivery of the final state, alongside ordering/rejection, geometry, retained answers and preference checks. Actual native ChatGPT iOS timing remains pending.

## GDPR questions and account data controls — 17 October 2026

Rechecked the official [tool/UI reference](https://developers.openai.com/plugins/reference) before adding descriptors. `get_privacy_information` is public, read-only and model-visible, with text/structured answers and a prepared privacy view. Export and account deletion are app-only tools without resource links; only `render_assessment` links the UI. Export requires the new account:export scope; deletion retains account:delete. Owner/version checks remain authoritative, and existing assessment-read grants do not gain profile access. Deletion is destructive and requires an exact typed `delete` input; text-only clients receive authenticated website controls. Visibility and annotations are not treated as authorization or proof that a human typed.

Exports use standard MCP Apps `ui/download-file`, gated on host capability, with an authenticated browser fallback. The private JSON is in result `_meta`, excluded from model-visible tool text and structured content. File cancellation/failure does not show success. No download domains, external frames, additional device permissions or expanded widget CSP are requested. The app clears its current recovery/model context after confirmed live-data erasure without claiming to delete the host’s retained conversation or memories.

Local synthetic tests cover typed confirmation, owner isolation, exports beyond 100 records, private metadata, cancellation, failed identity cleanup and retry, and session invalidation. Auth0 read:users/delete:users permission configuration and native ChatGPT/iOS download/confirmation behavior require live verification. No real user account is deleted to test this feature. This work does not certify GDPR compliance or directory acceptance.

## Inline-only presentation after repeated chat-sheet reports — 17 October 2026

The user continued to see ChatGPT's conversation sheet over the fullscreen plan and explicitly requested that the app stop that behavior. The complete-plan control now expands and collapses details in the same component. Display-mode request/subscription code was removed from the application bridge; host display changes do not alter detail state. Both MCP Apps initialization and `_meta["openai/ui"].availableDisplayModes` advertise only `inline`. This uses the documented [resource presentation declaration](https://developers.openai.com/plugins/reference#declare-display-modes-before-the-ui-loads), rechecked on 17 October 2026. No custom protocol, CSS attempt to hide host chrome or CSP change is introduced.

Unit and simulated-host tests cover new and saved plan expansion, local collapse, unchanged parent display state and inline-only metadata. These checks establish that our app does not request another surface; they cannot guarantee how every ChatGPT native client renders its own controls. Deployed metadata refresh and native iOS confirmation remain separate evidence.

After deployment and connection refresh, an actual ChatGPT desktop test expanded and collapsed a server-prepared synthetic result within its existing inline card. No fullscreen or conversation sheet opened during those toggles. The initial renders required Try again, and the welcome's track-selection tool call failed separately; neither is claimed fixed. The host retained its existing CSP-off development indicator, so this navigation check is not evidence of host CSP enforcement. See [staging evidence](staging.md#inline-only-plan-expansion--17-october-2026). Native iOS confirmation remains pending.

## Component review implementation — 17 October 2026

Rechecked the official [UI guidelines](https://developers.openai.com/plugins/concepts/ui-guidelines) and [authentication guidance](https://developers.openai.com/plugins/build/auth) before these changes. The stable labelled plan control retains keyboard focus and exposes aria-expanded/aria-controls. Native named disclosures keep one action open at a time without nested scrolling or nested action details. Optional steps no longer inherit the scored-question height minimum. Question choices use action chevrons and selected-answer checks; one opening confidence cue explains immediate advancement.

Only render_assessment links the UI resource. It and get_assessment retain guest access and optionally use an already authenticated assessments:read principal to return validated preferences in custom private result metadata. Structured and text assessment data remain unchanged. Read failures fall back to defaults; no preference write or assessment-history fetch occurs. Existing OAuth challenges remain intact. The component distinguishes those challenges from generic failures and offers an explicit standard message to help connect the account, with no automatic save. Actual ChatGPT authentication recovery and settings propagation remain host checks.

Privacy returns to its originating screen, detects standard download capability, and retains a browser fallback and typed deletion. Embedded branding relies on host app identity; the official logo remains in standalone surfaces. Inspection of the current custom development connection showed a generic plugin icon, not a configured official logo. This does not establish branded directory publication. No display modes, CSP allowlists or native host security settings changed. These improvements reduce inline complexity; the entire wizard still lives in one component, so no assertion of perfect guideline compliance or approval is made.

## Compact utility row — 17 October 2026

A later native iOS screenshot showed excessive space between choices and three separate utility/footer rows. One shared toolbar now provides labelled outline icons for Back, Home, Help, Skip and Privacy, retaining 44px targets. Result editing shares the same utility row. Uncertainty stays a text-labelled answer; hints expand in place and reset on question changes. The embedded step drops inherited outer section margins; the standard question content minimum is reduced to 500px while allowing long text to grow. Browser checks bound the utility gap and verify one row at ordinary sizes, reflow at magnification, accessibility and stable question geometry. This is a component layout change; bridge behavior, protocol metadata, scopes, CSP and privacy enforcement are unchanged. Native iOS adoption of this build remains a fresh-device-session check.

### Embedded client metadata JSON validation — 17 October 2026

Actual desktop ChatGPT rejected `tools/call` with `-32000` when an optional
container height was explicitly `undefined` inside request metadata. The client
allowlist now removes nested undefined properties through JSON normalization;
valid technical hints remain available. Standard MCP Apps calls, tool visibility,
resource metadata, OAuth and CSP are unchanged. The focused unit regression was
observed failing against the old implementation and passing after the fix; the
embedded fixture now models the host's undefined dimension. Initial sandbox
navigation and native iOS behavior require separate host evidence.

Final validation: [CI run 39055439534](https://github.com/steven-khimba/aiwards/actions/runs/39055439534)
passed the complete gate and both embedded WebKit cases on Linux at commit
`d5aca5e`. A real desktop ChatGPT session completed track selection, six questions
and evaluation after the host’s Retry. Initial panel startup remains unresolved;
this is not a native ChatGPT iOS verification.

## Review-fix resource compatibility — 17 October 2026

Rechecked the official [MCP UI guide](https://developers.openai.com/plugins/build/chatgpt-ui) and [plugin reference](https://developers.openai.com/plugins/reference). The guide treats resource URIs as cache keys and calls for a new URI when component changes are breaking; the reference prefers _meta.ui.resourceUri and supports openai/outputTemplate as a compatibility alias. Current descriptors retain both fields and continue publishing the current HTML hash.

A standard MCP ResourceTemplate now keeps older hashed assessment addresses readable as aliases to the current compatible component. Only the expected namespace and 64-character lowercase hexadecimal revision match. Returned URI, MIME type, domain and CSP remain consistent. These aliases do not preserve immutable historical HTML, and future incompatible view/bridge changes must retain a compatible implementation. Transport tests cover release A discovery followed by release B resource reads. Existing numbered aliases and renderer-only UI linking are unchanged. Actual ChatGPT refresh/initial-load reliability and native iOS behavior remain pending host checks; no directory approval or deployment is implied by local tests.

### Internal architecture hardening

The October 17 architecture refactor shares tool input/output schemas between MCP registration and the typed UI bridge, separates registration from Worker transport, and preserves existing annotations, authentication metadata, settings schemas, render-only resource links, private export metadata and resource compatibility aliases. This is internal restructuring, not a new protocol or submission claim. Regression tests cover recovery/replay ordering, stale calculations, deletion precedence and account isolation. Browser/WebKit checks are local evidence only; native ChatGPT iOS rendering, directory approval and deployment remain separate checks.

Local verification after the refactor: 223 unit/integration tests and 66 Chromium desktop/mobile cases passed. WebKit revision 2370 crashed before opening a page on this Mac, including with a fresh isolated installation and one worker; its two smoke cases were subsequently verified on Linux in [CI run 39065531208](https://github.com/steven-khimba/aiwards/actions/runs/39065531208) at commit `a82b0d6`, alongside the complete quality gate, without retries. No native ChatGPT iOS test is claimed.

Staging version `9bba82c3-2bf7-4164-96ea-8d234d322f5e` now serves this revision. Live verification matched preview/resource HTML, retained the previous hashed resource alias, confirmed render-only resource links among 14 tools and passed both simulated embedded Chromium mobile cases. Real ChatGPT initial-load reliability, native iOS and directory review remain pending; see [deployment evidence](staging.md).

## Completion saving and guest recovery

Rechecked the official [plugin reference](https://developers.openai.com/plugins/reference) for tool-result `_meta` and component-only data delivery. Guest ownership is app-generated, not inferred from MCP client info or the host widget-session identifier. The component sends its recovery key in private request metadata, and guest exports use private result metadata with a filename-only public output. Both guest data tools declare app-only visibility; only render tools link UI resources. The existing save tool advertises noauth alongside scoped OAuth, while the server enforces either a private guest key or the authenticated write scope and current account version. Completion disclosure replaces the former guest-transient copy. Native/text-only clients still need an explicit save request and remain useful without UI. Actual host approval, recovery persistence and native iOS behavior require separate live checks.

## Submission preparation — 21 October 2026

Re-fetched the official [submission guide](https://developers.openai.com/plugins/deploy/submission),
[packaging/authentication guide](https://developers.openai.com/plugins/build/plugins)
and [plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines)
before changing package metadata and review material. The listing now includes
all four required URLs, a subtitle below 30 characters, the unchanged official
logo inside a self-contained square SVG, three starter prompts and accurate
illustrated guest-save/recovery disclosure. Exactly five positive and three
negative acceptance cases and initial release notes are embedded; none is marked
as having passed in production or a real host. No reviewer password/instructions,
secret, lifecycle hook or installed app-reference is included in the ZIP.

OpenAI documents `extensions.com.openai.auth` on an MCP server, including mixed
OAuth/CIMD. The fetched bare Agent Plugins MCP JSON schema nevertheless disallows
that property. The package keeps OpenAI's documented declaration and explicitly
requires portal validation; local success is not reported as external schema or
submission approval. The new preflight is read-only and reports public ingress,
publisher/video and other unmet requirements honestly. Production remained closed
in the live health probe (HTTP 403); Auth0 and final publisher details remain pending.

The setup workflow no longer offers paid training; fresh recommendation-format
copy uses neutral self/peer/team practice. The public-review plugin does not sell
services, initiate bookings or direct users to checkout. This does not assert
that any future training commerce would meet current policy. Directory scans,
publisher identity, complete reviewer video, real production account-lifecycle
checks and native ChatGPT/iOS behavior remain separate gates.

### Individual publisher details — 21 October 2026

Rechecked the official [submission publisher fields](https://developers.openai.com/plugins/deploy/submission)
and [individual verification requirement](https://developers.openai.com/plugins/deploy/app-review).
The owner supplied Steven Kearney as the individual publisher and steven@khimba.ai
as support/privacy contact. The regenerated draft uses these values for author
and developerName; public legal/support pages identify the same provider/contact.
This records owner-supplied details, not completed OpenAI identity verification,
mailbox verification, legal certification or public production deployment.

### Dedicated support/privacy address — 21 October 2026

The user requested support@khimba.ai. Cloudflare's dashboard confirms an Active
exact-address forwarding rule to the owner's existing verified destination,
matching the existing Steven address. Rechecked the official
[submission author/contact fields](https://developers.openai.com/plugins/deploy/submission)
before rebuilding the draft with the dedicated address. Publisher identity stays
Steven Kearney. Routing configuration is verified; end-to-end mail delivery,
send-as setup, OpenAI verification and final submission are not claimed.

### Actual portal import — 22 October 2026

Rechecked the official [submission and domain-verification guide](https://developers.openai.com/plugins/deploy/submission)
while uploading the production draft through Chrome. OpenAI Platform accepted
version 0.1.0 under the verified Individual — STEVEN KEARNEY identity and created
plugin `plugin_asdk_app_6ada466805dc8191991b915c93627c59`, draft
`appsub_6ada4668060c8191b91249bbbee21c90`. The connection modal reads the packaged
`extensions.com.openai.auth` as Mixed Auth with CIMD. This is actual portal import
evidence resolving the bare-schema discrepancy above; OAuth account authorization,
full tool scans and directory approval are distinct checks.

The portal provided the exact plain-text domain challenge for
`https://aiireland.khimba.ai/.well-known/openai-apps-challenge`. Its previously empty
production configuration now contains that public token. No shared hostname token
was replaced, and no credential was put in the package. Review credentials remain
outside the ZIP. Uploading the draft did not submit it for review or publish it.

The public challenge endpoint returned HTTP 200, `text/plain; charset=utf-8`,
and a byte-exact token after deployment of Worker
`408f2131-6380-4314-8622-f5f3ccda3f3f`. OpenAI's connection modal then changed to
**Domain verified**. Connect reached the application's explicit OAuth consent
page; the owner is being asked to approve the displayed scopes before proceeding.
Full quality checks passed before deployment. The read-only production preflight
continues to report only the complete review-video URL as pending.

### Connected portal scan — 22 October 2026

After owner-approved OAuth consent, the API-provisioned reviewer signed in through
the normal Auth0 browser flow. OpenAI Platform reports Configured, Authorized and
Domain verified. It discovered all sixteen tools and server instructions, and
shows “No findings in the latest MCP scan.” Both bundled skills show Checks passed.
The category-confidence warning is non-blocking. Dedicated reviewer credentials
and sign-in steps were saved only in the secure review form, confirmed by its
Progress saved message. The complete recording URL and final attestations are
still pending; Not submitted and Not published remain the portal states.

### Reviewer data-lifecycle evidence — 22 October 2026

Rechecked the official [submission requirements](https://developers.openai.com/plugins/deploy/submission)
before refreshing the evidence. The API-created reviewer completed normal login,
explicit account saving, history/read and verified JSON export. A separate account
received only `Assessment unavailable.` for the reviewer's known saved-result URL.
After explicit owner confirmation, a disposable third account completed typed
permanent deletion; the receipt confirms sign-in profile removal and access
revocation. The old browser session lost access, and a read-only production D1
query found zero deleted-fixture rows while retaining the reviewer's result.
This verifies the website account flow; fresh native-host acceptance and a complete
reviewer-accessible walkthrough URL are still pending. These checks do not imply
review submission, directory approval or publication.

### Fresh host check and custom metadata refresh — 22 October 2026

Following the official [metadata refresh flow](https://developers.openai.com/plugins/deploy/connect-chatgpt),
refreshed the existing AI Ireland Production custom connection. Before refresh,
its model reported v1-only render validation while the live MCP descriptors and
questionnaire support v2; in-component question loading also failed. After Refresh
tools and a new conversation, a prepared questionnaire rendered after one host
Retry, company questions loaded through the bridge, and completion showed the
provisional result, single-respondent limitation, successful guest save and full
plan. The dedicated reviewer then completed ChatGPT OAuth and authenticated MCP
history returned the expected retained v2 personal result.

Initial component mounting failed in both fresh conversations and succeeded after
one Retry each. The root cause of that first-mount failure remains unconfirmed.
A direct live resource read returned HTTP 200 in approximately 0.19 seconds with
1,337,390 bytes of HTML; this does not establish the host's resource delivery path.
Native iOS confirmation is pending. Do not describe the first-load check as passed.

## Bounded component loading recovery — 22 October 2026

Rechecked the official [custom UI guide](https://developers.openai.com/plugins/build/chatgpt-ui)
and [troubleshooting guide](https://developers.openai.com/plugins/deploy/troubleshooting).
The implementation retains the standard MCP Apps bridge and registers listeners
before initialization. The installed ext-apps 2.0.3 public `connect` and
`callServerTool` APIs accept request timeout/abort options; initialization failure
closes its transport. No protocol metadata, new capability or network domain is
introduced.

The component now shares one bounded connection operation, closes failed
transports before reconnecting, and retries transient startup failures at most
twice. It also retries transient questionnaire/evaluation reads at most twice.
Backoff is 500 ms then 1500 ms; handshake attempts time out after five seconds,
read attempts after ten seconds. Existing answers and initial recovery arbitration
are preserved. Closing the component cancels pending recovery. Authentication,
validation, tool-level errors, rate limiting and explicit Retry-After responses
are not retried. No write, deletion, export or render action is replayed.

Tests exercise rejected and unanswered handshakes with the real bundled SDK,
transient question failures, bounded attempts, cancellation and one-shot writes.
These checks demonstrate app-controlled recovery after JavaScript starts. They
do not establish the cause or resolution of ChatGPT's separate first-mount error
panel, nor native iOS acceptance. The public browser/text fallbacks remain.

Live verification after deploying `8c5e2c30-c239-4a0b-8375-d3fee378da14` and
refreshing the custom connection still reproduced the first-display error in a
new desktop ChatGPT conversation. One host Try again opened the component;
personal-track selection, the confidence step and the first question then
worked. No completion or save was performed. Evidence is recorded in
`dist/submission/evidence/retry-fix-first-display-error.png` and
`dist/submission/evidence/retry-fix-live-question.png`. The first-load host check
remains failed; component recovery must not be presented as a fix for that panel.

The [22 October production deep dive](debugging/ios-widget-loading.md#production-first-display-deep-dive--22-october-2026)
reproduced the failure again in both an existing tab and a completely new browser
tab. Direct legacy/auto SDK calls and three protocol-header resource checks
passed. A metadata-only Worker trace observed HTTP 200 with no exceptions; the
successful host Retry required no additional observed Worker request. These
observations do not expose ChatGPT's internal loader cause. At that stage the
Network-panel capture was blocked by the locked Mac. The subsequent comparison
below qualifies those controller-attached failures; independent native iPhone
confirmation remains pending. No runtime change or new deployment was made.

### Native-only control and OAuth availability follow-up — 22 October 2026

Subsequent native-control tests qualify the desktop first-display evidence:
two fresh Chrome tabs opened without claiming them in the DOM browser controller
mounted the same stored illustrated welcome immediately, without Retry. A fresh
controller-created tab failed again; a tab first loaded natively still worked
after later controller attachment and reload. The observed 20.01-second stalled
outer navigation is therefore strongly associated with the initial controller
lifecycle, not established as a production UI defect. These are stored-result
mount checks, not new successful tool executions or native iOS acceptance.

A new account-linked execution was blocked by an expired connection. ChatGPT's
Reconnect requested `https://chatgpt.com/oauth/client.json`, which returned an
empty HTTP 404 in direct and native-browser checks. The official
[authentication guide](https://developers.openai.com/plugins/build/auth) was
rechecked and still documents that stable CIMD URL, with DCR as a builder-selected
alternative. No authentication verification was weakened and no connection-mode
migration was performed. See the updated
[investigation](debugging/ios-widget-loading.md) for evidence and limitations.
Production is unchanged; fresh linked execution and iPhone first-open checks
remain pending.

### OAuth metadata outage recovery — 22 October 2026, 21:00 UTC

Rechecked the official [authentication guide](https://developers.openai.com/plugins/build/auth)
and [MCP packaging reference](https://developers.openai.com/plugins/build/plugins).
The generated package now explicitly selects `client.mode: "dcr"` and the
release origin's `/oauth/register` endpoint. The existing Worker already supports
DCR; no deployment or authentication bypass was required. CIMD validation remains
enabled for existing clients. Submission preflight now checks the DCR endpoint,
issuer, scopes and S256 discovery. A regression test registers a public client,
rejects incorrect PKCE and an unregistered redirect, exchanges and refreshes
tokens, and accesses authenticated MCP while all external metadata fetches would
return 404; no metadata request occurs.

The new **AI Ireland Production (DCR)** custom connection
(`plugin_asdk_app_6ada78bdb8008191b89cecc54ed678ef`) explicitly selected DCR in
ChatGPT's Advanced OAuth settings. Its live authorization used a registered client
ID and S256. Consent and sign-in completed, ChatGPT reported the Primary account
connected, and private assessment preferences loaded with OAuth in use. Evidence:
`dist/submission/evidence/dcr-chatgpt-connected.png`.

The updated ZIP was uploaded to the existing submission draft. Its connection
dialog displays Mixed Auth and the DCR JSON, but the portal's reconnect still
requested the previously configured CIMD client ID. During this check OpenAI's
metadata URL recovered to HTTP 200 (544 bytes), and portal authorization then
completed. This recovery is external; the draft's existing client must not be
described as verified DCR. The explicitly configured custom connection is the
verified DCR path. No legal attestations, submission or publication occurred.

The original **AI Ireland Production** custom entry was also reauthenticated
after the metadata endpoint recovered; its authentication-update requirement
cleared and its authenticated assessment preferences loaded. It retains its
original CIMD configuration, so the DCR entry is the
explicit alternative for avoiding future metadata-document outages.

`pnpm check:all --workers=1` passed: 291 unit/integration tests and 86 browser
tests, with unchanged strict checks and per-file coverage requirements. These
OAuth checks do not resolve the separately documented native iPhone first-open
acceptance check.

### Review submission confirmed — 22 October 2026

After the owner explicitly approved the six final legal/policy declarations,
submitted the prepared package through the OpenAI portal. Its plugin list
confirmed **Version 1.0.0 · In review**, MCP configuration **Configured**, and
publication **Not published**. The saved evidence is
`dist/submission/evidence/ai-ireland-submitted-in-review.png`. Earlier notes that
legal approval or submission was pending are historical. This is submission
evidence only; OpenAI approval, public publication and the separate native iPhone
first-open check are not established by it.
