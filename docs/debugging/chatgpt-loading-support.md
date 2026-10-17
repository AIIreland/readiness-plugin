# Draft: AI Ireland component fails on first load, succeeds on retry

This is a draft for the account owner to submit. No message has been sent.

## Symptom

On 17 October 2026 the user reported an empty grey app region in ChatGPT on iPhone. The model narration claims that the assessment was opened, while no component content is visible. Exact current iOS/ChatGPT versions and the state after 30 seconds remain to be confirmed.

The desktop web client reproduces a first-load failure after refreshing the custom MCP connection and repairing a separate OAuth refresh failure. It reports **Couldn’t display AI Ireland**, with **This response couldn’t load** beneath it. The host's **Try again** action then loads the illustrated welcome. The exact internal cause and whether it is shared with the iPhone symptom remain unconfirmed.

## Reproduction

1. Connect the existing AI Ireland custom MCP server at `https://ai-ireland-staging.stevenkearney.workers.dev/mcp`.
2. Refresh its tools and use **Try in chat** to open a new conversation.
3. Ask: “Open the AI Ireland assessment welcome screen only. Use general questions. Do not save anything.”
4. Observe the failed initial component and host error message.
5. Select **Try again**. The illustrated personal/company chooser loads.

App identifier: `asdk_app_6ad298470ebc819182c37d0339874710`.

Deployed Worker version: `3f60f9ad-a533-470d-8e31-9a717eaa2d95`.

Current server UI resource: `ui://ai-ireland/assessment-553422724b8299c791ba9242e586544f6deffc4bc710a9e7c69d5ad866d5f236.html`.

The host activity described starting the welcome screen; it did not expose which UI URI it used. No account credentials, token values, raw private assessments or unrelated chat contents are included here. The account owner can supply the failing conversation link privately through the support channel.

## Checks already completed

- Live MCP discovery and resource reads return the expected self-contained HTML, correct MCP Apps MIME type and equivalent standard/compatibility metadata.
- The public `/preview` matches the generated bundle and works with guest answers.
- The standard MCP Apps SDK, dedicated domain, empty external CSP allowlists and renderer-only resource link remain in place.
- The latest local application gate passes 189 unit/integration tests and 58 Chromium browser tests, including a sandboxed simulated host. These are not native iOS tests. The first GitHub Actions run failed seven browser cases; CI and local evidence are distinct.
- Earlier controlled tests with the full component, SDK-only component and a 1,061-byte dependency-free diagnostic all failed on first desktop opening. The latter diagnostic loaded on retry. That comparison makes application artwork and React unlikely causes of that reproduced navigation failure.
- Earlier Chrome DevTools evidence showed the first sandbox document navigation stalled for about 20 seconds with zero bytes transferred and an `about:blank` frame. It does not expose the internal host cause.
- A separate authentication failure prevented refreshing the connection. MCP 401 and token-endpoint 400 responses were observed without response bodies. Reconnecting with existing permissions restored metadata refresh, but the first-load failure remained.
- Current captured warning/error categories were Statsig errors. They have not been attributed as the root cause.
- A fresh [desktop reproduction](https://chatgpt.com/c/6ad3ae0f-3858-83eb-80d0-dd99a0a166cd) shows “Couldn't open Show AI Ireland screen,” followed by incorrect model narration that it opened. A metadata-only tail records successful token refresh and MCP HTTP 200 responses during the initial request, without Worker exceptions. Retry loads the welcome. That earlier track-selection failure was subsequently traced to our nested undefined client dimension in request metadata, fixed and verified through all six questions and evaluation in [a fresh ChatGPT test](https://chatgpt.com/c/6ad3b267-0e28-83ed-bf5b-4d407a5c974a). The fresh test still required Retry for its initial load. The server now supplies explicit preparation/visibility guidance, a browser fallback and “Assessment prepared” invocation status. These improve failure messaging, not the underlying host load.

## Requested investigation

Please correlate the first failed component/sandbox load with the host's loader diagnostics, including why retry succeeds, and check whether the iPhone grey region shares the same failure. We can provide a minimal diagnostic component through an agreed test connection; it is not currently deployed over the working app.

[Current welcome after retry](screenshots/chatgpt-retry-welcome-2026-10-17.png).
