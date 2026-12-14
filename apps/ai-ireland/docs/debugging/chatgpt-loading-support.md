# Draft: controller-associated sandbox stall and separate OAuth metadata 404

Prepared for the account owner. **Not sent.** Last updated 22 October 2026.

## Latest findings

Two new Chrome tabs opened using native mouse/keyboard controls loaded the same
stored illustrated welcome first time, without Try again. A fresh tab created
and navigated by the DOM browser controller then failed again. Attaching the
controller after a native tab had already loaded did not break its subsequent
reload. This strongly implicates the controller's initial tab/frame lifecycle in
the reproduced desktop stall; it does not establish an internal root cause or
explain native iOS. No runtime or security configuration was changed.

Native DevTools captured the failing outer document: 20.01 seconds stalled,
zero bytes transferred, no response headers, frame still `about:blank`, initiator
`225911.337527e12b.js` on `chatgpt.com`. These controller-attached results must not
be presented as evidence that an ordinary uncontrolled tab fails.

A separate blocker prevents a new account-linked tool execution: ChatGPT now
marks the production connection expired. Its Reconnect flow requests the stable
client identifier `https://chatgpt.com/oauth/client.json`. That URL returned an
empty HTTP 404 at 20:38 UTC on 22 October 2026 (ray
`a4eb4e853e3bbdfe-DUB`), confirmed independently in native Chrome. Our authorize
page returned its generic verification failure. The exact server exception was
not captured. The current official authentication guide still documents this
client URL. No metadata-verification bypass or guessed client registration was
introduced.

The illustrated welcome is verified on first opening of a stored response.
Fresh account-linked execution and the independent iPhone check remain pending.

## Earlier controller-attached reproduction

1. Use the existing custom **AI Ireland Production** plugin in ChatGPT web.
2. Open its details and select **Try in chat**. A completely new Chrome tab also reproduces this.
3. Ask: “Open only the illustrated welcome for a synthetic load test. No memories, answers or saves.”
4. The render tool prepares `{ "view": { "screen": "welcome" } }`, but the host shows **Couldn’t display AI Ireland Production** and **This response couldn’t load**.
5. In the paired test, one host **Try again** mounted the illustrated welcome without another observed Worker request. No assessment was completed or saved.

AI Ireland production target: `https://mcp.aiireland.ie/mcp`. Confirm the cutover before testing.

Custom plugin: `plugin_asdk_app_6ad90b0dea048191a25303d090f7f5bd`.
App: `asdk_app_6ad90b0dea048191a25303d090f7f5bd`.
Development version: `asdk_app_v_6ad90b0dea1c8191a234d2706cfdd50b`.
Worker version: `8c5e2c30-c239-4a0b-8375-d3fee378da14`.

Current resource:
`ui://ai-ireland/assessment-e2559fff0e4e511705b0549759d3095fa9002a5a45b83c0f6980110082fbe118.html`.
Its HTML is 1,338,998 bytes. The suffix matches its SHA-256.

The owner can share the clean-tab reproduction through the agreed support channel.

## Evidence and limits

- Direct initialize, welcome render and resource read pass with protocol headers `2025-03-26`, `2025-06-18` and `2025-11-25`. Resource reads return the same complete HTML in 114–163 ms.
- The installed MCP client SDK 2.3.1 successfully connects, renders welcome and reads the resource in both legacy and auto modes. Neither test mounts the actual ChatGPT sandbox.
- The resource uses `text/html;profile=mcp-app`, a dedicated domain, an empty external CSP allowlist, matching standard/compatibility metadata, and a versioned URI. Only the render tool links a resource. JavaScript, CSS and artwork are bundled into the HTML.
- A metadata-only Worker tail observes two MCP POST responses during the two latest render attempts: HTTP 200, outcome `ok`, no exception names. The successful Retry in the paired test produces no additional observed Worker request. The tail does not inspect RPC bodies; HTTP 200 alone does not prove every logical result succeeded.
- The failure reproduces in an entirely new browser tab with only one app iframe present, so retained previous-chat frames do not explain that reproduction.
- Earlier controlled comparisons with the full illustrated app, an SDK-only component and a 1,061-byte dependency-free diagnostic all failed first opening; the tiny diagnostic loaded on Retry. Dedicated and default sandbox domains were both tested. Those are historical tests; diagnostic probes are not currently deployed.
- Current native Chrome DevTools confirms a 20.01-second stalled navigation with zero transferred bytes in the controller-attached tab. Native-only control tabs succeed, as described above.
- Captured current browser warnings/errors were Statsig categories, without an app-specific explanation. This does not establish Statsig as the cause.
- The app now gates tool calls on connection readiness and has bounded transient handshake/read recovery. Those changes cannot execute before app JavaScript starts. The controller-associated first-display failure persists; native-only control tabs mount successfully.
- `pnpm check:all --workers=1` passes 290 unit/integration tests and 86 browser cases. These simulate hosts; they do not establish native iOS acceptance.
- The production connection also displayed a settings-read error during this investigation. Its logical response was not captured, so it is not yet linked to the first-display symptom.

The user previously reported empty regions on iPhone and gave ChatGPT version
`1.2026.272`. A fresh independent iPhone first-open test is pending; the current
desktop symptom must not be assumed to have the same native cause.

## Requested investigation

Please investigate the browser controller's first-tab sandbox attachment and
navigation lifecycle using the native-only comparison above. Separately, restore
or explain the documented stable OAuth client metadata URL's 404 response, and
confirm the supported recovery path for an existing custom connection. Do not
assume the historical native iPhone symptom shares the desktop controller cause.

The local evidence directory is `dist/submission/first-display-diagnosis/`.
It contains public transport/SDK summaries, a sanitized HTTP trace and screenshots.
No passwords, tokens, request headers/bodies, private assessment answers or
unrelated chat contents are included. Full historical comparisons and their limits
are in [the loading investigation](ios-widget-loading.md).
