# Embedded app loading investigation — 17 October 2026

## New “Couldn't open” report and desktop reproduction

A user photograph shows “Worked for 23s” and “Couldn't open Show AI Ireland screen,” while model narration directs the user into the unavailable panel. The photograph does not identify the failing tool error, client version or Retry outcome. Those details and the conversation link have been requested.

A fresh [desktop test](https://chatgpt.com/c/6ad3ae0f-3858-83eb-80d0-dd99a0a166cd) reproduces “Couldn't open Show AI Ireland screen” and “Couldn't display AI Ireland.” The reply incorrectly says the screen opened. A metadata-only Worker tail during the initial request records a successful token refresh and MCP HTTP 200 responses with no Worker exceptions; it does not prove the component loaded or identify every logical tool outcome. Retry visibly loads the illustrated welcome. Selecting “Assess myself” then produces a recoverable question-loading error. The [cropped app pane](screenshots/chatgpt-track-error-after-retry-2026-10-17.png) records that second failure without unrelated account details. No answers were submitted or saved. No new account or access permissions were created.

The render description/text result and packaged skills now explain the difference between preparation and visibility, give one host Retry and the actual browser preview URL, and retain the text-only route. Invocation status says “Assessment prepared.” This mitigates misleading narration; the initial native/client load and post-retry tool failure remain unresolved. Previous tiny-component comparisons remain relevant; no further artwork, CSS, CSP or display-mode changes were made to speculate about their cause.

After deployment and connection refresh, a [fresh desktop conversation](https://chatgpt.com/c/6ad3af68-0248-83eb-ae1b-47020aa1a004) still fails the initial component load. Reporting its visible error produces the [intended recovery response](screenshots/chatgpt-loading-recovery-2026-10-17.png): it distinguishes preparation from display, offers one Retry, links the browser assessment and offers text questions without another tool call. No answer was submitted or saved. This is one successful model-guidance check, not a loading fix or proof of native iOS behavior. The host retains its existing CSP-off developer indicator; it was not changed and the test does not establish host CSP enforcement.

## Compact toolbar verification follow-up

The staging preview and MCP resource both match the compact-toolbar bundle at `ui://ai-ireland/assessment-c6447bb9fc3209447df7d7b26baef4fe19bf43f2797bb2f1e9d5fe9c771d140b.html`. A fresh browser run passes all 58 desktop/mobile Chromium cases, including the single 44px toolbar row, bounded space below the final answer, image decoding, both themes, magnified reflow and stable question geometry. These checks simulate a host and phone dimensions; they do not inspect the native ChatGPT app.

Both WebKit embedded cases fail before page creation because Playwright WebKit build 2370 exits with SIGSEGV. A separate blank-page startup probe reproduces the crash without loading any application code. The iPhone 13 device descriptor does select WebKit; this is not a successful WebKit run. No iOS simulator is available through `xcrun simctl` on this machine. A fresh screenshot from the user's ChatGPT iPhone app has been requested to verify adoption and the actual native layout. Native validation remains pending. No runtime source or deployment changed during this verification.

## Conclusion and limits

The reported iOS screenshots contain an empty app region and separate conversational questions. On the same user's ChatGPT account in desktop Chrome, a new render repeatedly fails before the app's HTML runs. Clicking **Try again** loads it successfully. This investigation isolates the reproduced desktop failure to the initial sandbox navigation/loading path. It does not establish the internal cause in ChatGPT, distinguish every browser/network contribution, or prove that the iOS failure has the same cause.

No confirmed iOS fix is claimed. No account answers were saved, changed or deleted by these tests. No security settings were disabled. HTTP diagnostics retained only method, path, status, outcome and exception names; no headers, queries, answer payloads or application logs were recorded.

## Controlled comparisons

| Component                                     |       HTML size | Domain       | Startup                   | First open | Retry                           |
| --------------------------------------------- | --------------: | ------------ | ------------------------- | ---------- | ------------------------------- |
| Full illustrated v8                           | 1,234,761 bytes | Dedicated    | Existing two-tool start   | Failed     | Illustrated chooser loaded      |
| SDK-only diagnostic, no React, CSS or artwork |   601,522 bytes | Dedicated    | Existing start            | Failed     | Connected; tool result received |
| Dependency-free protocol probe                |     1,061 bytes | Dedicated    | Existing start            | Failed     | Connected; tool result received |
| Same dependency-free probe                    |     1,061 bytes | Host default | Explicit data then render | Failed     | Connected; tool result received |
| Same dependency-free probe                    |     1,061 bytes | Host default | Explicit render-only turn | Failed     | Not needed for this comparison  |

Each changed resource used a fresh diagnostic URI and the connected plugin's tools were refreshed. Diagnostic deployments were temporary and are not production components. The formatted [probe fixture](../../tests/fixtures/widget-loading-probe.html) preserves the tiny test for reproduction. It has no dependencies, artwork, styles, business logic, network fetches or account operations. Its raw protocol implementation is a diagnostic fixture only; the actual app continues to use the standard MCP Apps SDK.

Chrome DevTools showed the initial dedicated sandbox document request pending with zero transferred bytes, then **Stalled**, total **20.01 seconds**. The first iframe remained `about:blank`; the retry loaded the host's sandbox and then the probe's “Connected to ChatGPT” and “Tool result received” markers. This is evidence against image decoding, CSS, React, SDK bundle size or app initialization code causing that specific failed navigation. It is not evidence that every mobile rendering path works.

The metadata-only Worker tail observed successful MCP POST responses and no exceptions. It did not inspect RPC bodies, so it cannot identify which individual calls were `resources/read`, or prove that a particular host resource request occurred.

## Startup improvement

An [OpenAI Support forum response](https://community.openai.com/t/plugin-mcp-tool-call-ui-rendering-issue-on-the-chatgpt-ios-app/1389774/2) describes iOS rendering failures after another tool in the same turn and suggests mounting the UI first. Our welcome screen has no data dependency, so the server descriptions and packaged skills now direct a new illustrated assessment straight to:

```json
{ "view": { "screen": "welcome" } }
```

`render_assessment` is the first and only model-invoked tool for that welcome turn. Optional confirmed professional context belongs in `view.context`. The mounted app obtains questions after the user selects a track. Existing prepared-result, native-form and account flows remain supported. Only the render tool links the UI resource. This follows the [separate data/render architecture](https://developers.openai.com/plugins/build/chatgpt-ui#separate-data-processing-from-ui-rendering) without an unnecessary preliminary welcome call. The desktop probe still failed with a render-only turn, so this change is an iOS-targeted mitigation and simpler startup, not a demonstrated fix.

## Browser coverage

The embedded test now runs the actual bundled component in a sandboxed iframe with CSP blocking remote resources, fetches and unsafe-eval. It verifies decoded artwork, direct welcome rendering, partial-answer restoration, navigation and result expansion in the existing desktop/mobile Chromium suite.

The previous mobile project simulated an iPhone viewport using Chromium. A separate `pnpm test:e2e:webkit` command now runs the embedded cases in Playwright WebKit, and CI installs WebKit and runs that additional gate. On this Mac (macOS 26.0.1), Playwright WebKit 27.2 build 2370 crashes before creating a page, in both headless and headed runs. The OS crash report identifies `SIGSEGV` in `WKWebView` corner configuration. These runs provide no application result. CI execution and real ChatGPT iOS validation remain pending; thresholds were not reduced and no production files were excluded.

## Remaining verification

1. On the user's iPhone, record the iOS and ChatGPT versions and start a fresh app-mentioned conversation after refreshing the connection. Test the direct-render welcome and photograph its initial result.
2. If it fails, collect the native client diagnostics through OpenAI support. The [official troubleshooting guide](https://developers.openai.com/plugins/deploy/troubleshooting) requests a minimal reproduction, logs and tool transcript after server/component checks.
3. Correlate the failing first sandbox navigation with ChatGPT's internal loader trace. Current local evidence cannot reveal why it stalls. Do not keep changing artwork or loosening CSP to address a failure before app HTML loads.
4. Recheck the full illustrated app after the host issue is resolved. Local browser tests and a successful retry do not establish initial-load reliability or directory approval.

No support message has been sent automatically. The illustrated public `/preview` remains the alternate way to use the assessment while the embedded host issue is open.

## Final restored build

Staging version `4ed9d285-fc2d-4e5c-a009-0f9e8c65c691` restores the full illustrated v8 resource and dedicated origin, with the simpler welcome-tool instructions. All nine supported resource addresses match the generated HTML and `/preview`. The final quality gate passes 141 unit/integration and 44 Chromium browser tests; existing per-file coverage requirements pass. WebKit and native iOS limitations above remain explicit. Temporary probe builds are not active.

After the final deployment and connection refresh, a fresh normal prompt (“Start a guest AI readiness assessment with general questions. Do not save anything.”) showed “Rendered AI Ireland assessment welcome screen” in the activity view. The initial component still failed. Clicking **Try again** visibly loaded both illustrated track choices in the full component. This confirms restoration and the remaining first-load defect; it is not an iOS success claim.

## 13:22 screenshot follow-up: stale component identified

The user's later screenshots from ChatGPT iOS 1.2026.272 contain the earlier confidence wording (“about using AI”, “This is separate from your readiness”) and two-column mobile welcome. Current source instead contains “How confident do you feel using AI?”, optional/tap-to-continue copy, horizontal mobile choices and no automatic fullscreen requests. This visible mismatch establishes that the displayed bundle is old; it does not prove exactly which host cache supplied it.

The deployments had reused the v8 resource URI. Official OpenAI documentation identifies resource URIs as cache keys and permits existing contents to remain cached for up to an hour. The MCP adapter now hashes the entire HTML into the resource URI on every build/runtime registration, so changed JavaScript, CSS or artwork cannot reuse the old current key. Earlier resource addresses remain valid. A development connection refresh plus a fresh assessment is needed to adopt the new descriptor; existing mounted cards cannot be remotely replaced. This correction is separate from the earlier first-open stalled navigation investigation.

Fresh desktop host evidence after the refresh: [Open AI Assessment](https://chatgpt.com/c/6ad36b85-3174-83ed-ab44-be6943ac403a) rendered the current welcome and confidence screen after one **Try again**. The confidence title is “How confident do you feel using AI?” and helper begins “Tap a number to continue.” Track selection did not request a new display mode. DOM inspection found the returned compatibility policy applied (`input=pointer`, `layout=regular`, `lang=en-US`), establishing custom UI metadata forwarding for this desktop path. The first sandbox load still failed, and the surrounding model response also reported a load error; initial-load reliability remains unresolved. No confidence/assessment answers or account changes were submitted. This conversation is on the verified Optifly account and is left open as a fresh resource test; native iOS adoption remains pending.

## 14:24 iPhone screenshot and authenticated refresh recovery

The user's new screenshot shows a grey, empty component beneath a greeting and model narration that says the assessment was opened. The screenshot establishes no visible assessment content; it does not establish the component version, whether loading eventually completes, or the exact cause. A question about its state after 30 seconds remains pending. No iPhone cache expiry or successful native loading is inferred.

Direct live checks still match the deployed `db630155-1871-49f9-b246-5e8d7cf6069d` preview and hashed MCP resource. A live Chromium preview check verifies forward/back navigation, retained answers, 180ms full-opacity motion and reduced motion.

A separate failure was found on the user's existing ChatGPT connection. **Refresh tools** returned “Couldn’t update the app. Try again.” A single metadata-only Worker tail during a retry recorded MCP 401 and token-endpoint 400 responses. The trace did not capture bodies, headers, log payloads or query strings, and does not identify why the refresh token was rejected. The active ChatGPT account matched the one previously identified by the user. The existing primary connection was reconnected through the same `account:delete`, `assessments:write` and `assessments:read` permissions. No assessment was saved or deleted. Consent initially displayed an empty page; one browser reload displayed the consent controls. Sign-in completed using the existing identity session, returned to settings, and the next metadata refresh finished without the previous visible error.

A fresh **Try in chat** test requested only the general welcome screen with no save. After the authentication repair, its first load still showed **Couldn’t display AI Ireland** and **This response couldn’t load**. The activity reported starting the welcome screen. Clicking the host's **Try again** loaded the illustrated welcome with the current design wording and title-only image buttons. The [loaded welcome after retry](screenshots/chatgpt-retry-welcome-2026-10-17.png) is cropped to the app pane to exclude unrelated account/project details. No assessment answers were submitted in that test. The exact UI resource address used by that host invocation was not exposed in its visible activity; current server resource verification and visible wording are separate evidence.

The latest captured warning/error entries were categorised as Statsig errors; their detailed contents were neither retained nor used to assert a component cause. Reconnection resolves the observed refresh authentication failure, but it does not resolve the reproduced first-load failure. The current reproduction is on the web client, not on the iPhone. The first-load path between ChatGPT and its sandbox remains unresolved, with the earlier tiny-component/navigation comparisons still relevant. No production source was changed or redeployed during this follow-up. A support draft is available in [chatgpt-loading-support.md](chatgpt-loading-support.md); no support message has been sent.

## Confirmed question-load defect: undefined client dimensions (17 October)

The actual ChatGPT desktop bridge returned JSON-RPC error `-32000` with a
JSON-value validation failure at `_meta` when selecting a track after Retry.
DevTools inspection of that same `get_assessment` request showed
`ai-ireland/client.container = { maxWidth: 768, maxHeight: undefined }`.
The host advertised `serverTools`; the request reached its adapter and was rejected
before tool dispatch. This is evidence of a payload defect, not a missing tool
permission or an OAuth failure.

The client contract accepted optional nested properties with explicit `undefined`.
HTTP JSON serialization omitted them, masking the defect in preview and server
checks. `postMessage` structured cloning preserved them. The shared allowlist
normalizer now performs a JSON round trip after validation and before returning
client hints, removing undefined properties while preserving valid dimensions.
A regression test using the observed host dimensions fails on the previous code
and passes with the fix. The embedded browser fixture now supplies that same
undefined height and rejects an unnormalized tool request before returning questions.

Production UI builds also remove console calls, including the SDK's debug logging
of complete protocol payloads. No raw answers or authentication material were
added to diagnostic logging. Tool permissions, OAuth scopes and CSP are unchanged.
The initial panel-load timeout is a separate investigation; this fix must not be
claimed to resolve it without a fresh host test.

Staging version `25543699-4050-4c98-b353-ab8c011cf8de` was deployed with the
JSON fix and its tools refreshed in the existing ChatGPT connection. A fresh
[actual ChatGPT conversation](https://chatgpt.com/c/6ad3b267-0e28-83ed-bf5b-4d407a5c974a)
still failed the initial component load. After the host's Retry, selecting Personal
successfully loaded the confidence step. Six synthetic answers then progressed
through the wizard and `evaluate_assessment` returned the illustrated Building
result and 30-day plan. No save action was taken. This verifies the question-load
and evaluation repair in desktop ChatGPT, not initial loading or native iOS.
See [actual result evidence](screenshots/chatgpt-json-fix-result-2026-10-17.png).

The account's pre-existing “Enforce CSP for custom apps” switch is off. Its visible
explanation says it supplies restricted defaults to apps without a declared CSP;
our app already declares a restrictive CSP. No account security setting was changed.

### Linux CI findings

Remote run `39053783618` repeated seven browser failures while the macOS local
gate passed. The retained screenshots show the confidence endpoint caption
extending outside its narrow cell; it now wraps unbroken words. Linux font
metrics grew one question by 6.6875px beyond the shared minimum; the shared
minimum is increased by 8px, without imposing a fixed maximum or clipping text.
Embedded geometry assertions now request reduced motion, leaving the separate
motion tests active; Playwright’s cross-frame bounding box reported
43.99993896484375px for a 44px control even with reduced motion in run
`39055004314`. Target-size assertions now read the rendered rectangle inside
the iframe, avoiding the cross-frame coordinate conversion while retaining
the exact 44px minimum. That run passed the other 63 Chromium cases. The full theme/track axe audit
is split into independent tests with identical screen checks, and the multi-page
website audit has a 60-second budget. WebKit's configuration now replaces the
project list instead of merging it and rerunning all Chromium cases.

Final Linux verification: run `39055439534` at `d5aca5e` passed all 190
unit/integration tests, 64 Chromium cases and both embedded WebKit cases, without
reported retries. The in-frame rectangle check preserves the exact target-size
requirement. Staging `3f60f9ad-a533-470d-8e31-9a717eaa2d95` matches the verified
production bundle; the later commit affects tests and evidence only.
