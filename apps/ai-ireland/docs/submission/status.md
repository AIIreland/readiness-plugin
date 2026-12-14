# Submission preparation status — 22 October 2026

## AI Ireland production target

Use [the cutover guide](../ai-ireland-cutover.md) for https://mcp.aiireland.ie/mcp. Keep the existing service active until verification succeeds. The previous deployment evidence below applies only to Khimba.

## Current status: submitted for review

On 22 October 2026 at approximately 21:14 UTC, the owner explicitly approved the
six final legal/policy declarations. Accepted those declarations and submitted
the prepared AI Ireland package through the OpenAI portal. The portal returned
to its plugin list and confirmed **Version 1.0.0 · In review**, with MCP
configuration **Configured** and publication **Not published**.

This supersedes the historical pending-submission notes below. The portal's
displayed review version is 1.0.0; earlier draft uploads were labelled 0.1.0.
Evidence: `dist/submission/evidence/ai-ireland-submitted-in-review.png`.
OpenAI approval is pending; the separate Publish action becomes available after
approval. No directory publication or approval is claimed.

## Portal draft — 22 October 2026

The production ZIP was uploaded through OpenAI Platform under the selectable
verified identity **Individual — STEVEN KEARNEY**, in Personal / Default project.
The portal created AI Ireland version 0.1.0 (Draft).
Its review status is **Not submitted** and publication is **Not published**.

The imported MCP settings correctly show Mixed Auth with CIMD and the production
endpoint. This resolves the earlier uncertainty about portal acceptance of the
documented OpenAI authentication extension; it does not establish a completed
OAuth connection. OpenAI now confirms **Domain verified** for the production
hostname. Worker `408f2131-6380-4314-8622-f5f3ccda3f3f` serves the exact token as
plain text; the challenge and health probes both returned 200. The full
`pnpm check:all` gate passed (269 unit/integration and 82 browser tests) before
deployment. The read-only production preflight still has only the review-video
URL pending. The owner approved the displayed OAuth consent for assessment
read/write, account export/delete and offline access. The dedicated reviewer was created through Auth0’s signup API at the owner’s
request. Real browser sign-in completed and the portal now reports Configured,
Authorized, Domain verified and no findings in the latest MCP scan. All sixteen
tools were discovered. Dedicated reviewer credentials were saved only in the
secure portal form, which confirmed “Progress saved.”
Metadata
reports a non-blocking category-confidence finding; Productivity remains the
chosen category because the assessment provides a practical work improvement
plan. Both packaged skills now show **Checks passed**. Review information requires a dedicated
demo account and the complete accessible walkthrough video.

The final submission dialog was inspected without accepting its attestations.
It reports incomplete review information and disables Submit. Its legal,
third-party-rights and age-suitability attestations remain unchecked; the owner
must confirm them at submission time after the review material is complete.

The dated records below describe earlier milestones; this portal record
supersedes their statements that individual verification and draft upload were
pending. Current runtime deployment/quality evidence is in
[production status](../production.md) and the
[architecture completion audit](../architecture.md#code-and-architecture-completion-audit--22-october-2026).

## Earlier launch evidence — 21 October 2026

**Production is publicly deployed. The plugin has not been submitted, approved
or published by OpenAI. The disposable website account lifecycle is verified;
production ChatGPT guest interactions have been exercised and the owner reports
iPhone success. The remaining authenticated/recovery/isolation tests are pending.**

## Historical Khimba deployment

- Website: [aiireland.khimba.ai](https://aiireland.khimba.ai).
- Assessment: [production preview](https://aiireland.khimba.ai/preview).
- MCP: `https://aiireland.khimba.ai/mcp`.
- Worker: `ai-ireland-production`, version
  `e09ed96e-0565-418a-832c-c051df4c90b1`, deployed 21 October at 18:45 UTC.
  Wrangler confirms 100% traffic. The custom hostname was transferred from staging;
  production workers.dev and preview URLs remain disabled.
- Staging remains at its existing workers.dev address and returned healthy after
  the transfer. No staging accounts, assessments or recovery keys were copied.

The production read-only preflight passes HTTPS health, public policy/support
pages, OAuth discovery, required tools, guest-retention facts, renderer-only UI
metadata and byte-equivalent preview/resource delivery. Its only pending result
is the complete reviewer-accessible walkthrough URL. These checks do not exercise
OAuth login or prove a real ChatGPT component mounted.

Live synthetic guest checks passed for both tracks: evaluation, save, retry
without duplicates, export, wrong-key isolation, no-store responses, typed
lowercase deletion, empty post-deletion exports and rejection of later saves on
a deleted key. All fixture records were erased. The tombstone response is 403;
an initial smoke-harness expectation of 409 was corrected after source inspection,
without changing application behavior.

## Publisher and support

The owner chose individual publishing as **Steven Kearney**, with
**support@khimba.ai** for support/privacy. These details are in the draft package
and public configuration. OpenAI individual identity verification is still pending.

Cloudflare shows support@khimba.ai and steven@khimba.ai as active incoming aliases
forwarding to the owner's existing verified inbox. Catch-all remains disabled.
The approved Cloudflare outbound SMTP token is now installed in Auth0, with From
`AI Ireland <support@khimba.ai>`. A direct authenticated SMTP setup check to
steven@khimba.ai was accepted and Cloudflare confirmed **Delivered**. Auth0's
signup verification email was subsequently confirmed delivered to the disposable
account. Verification-link completion and password recovery remain pending. No
mailbox, additional Cloudflare plan purchase or Resend account was created.

## Production authentication

The owner promoted the existing EU-2 tenant to Production rather than purchasing
another tenant. The immutable hostname remains
`dev-54lp7iowe62el7yt.eu.auth0.com`. A dedicated AI Ireland Production client and
`AI-Ireland-Production` database connection have the sole production callback,
RS256, Client Secret (Post), Authorization Code and Client Credentials flows.
Shared default database and development Google login are disabled for production.
The secret is installed only in the production Worker.

Other apps, including Leaving Cert Maths staging, still share this tenant.
The owner approved the exact `read:users`/`delete:users` Management API client
grant. Auth0 confirmed 2 / 280 permissions and the selected pair after reload;
it has tenant-wide reach. The email provider is also tenant-wide,
as disclosed and approved. See [the production runbook](../production.md).

The owner created the disposable production account. Actual login, account saving,
history and reopening the complete saved record passed. Profile download exposed a
Cloudflare runtime incompatibility in redirect handling; the fix uses manual
redirects with fail-closed status checks and is deployed in production version
`4bb60f06-ddcf-4ea3-a248-5aebd462380b`. The browser's completed JSON download was
validated against the disposable account and its full saved assessment. Permanent
deletion then exposed a browser form-origin issue; the same-origin referrer-policy
fix is live in `e09ed96e-0565-418a-832c-c051df4c90b1`. The owner-approved retry
completed: the receipt confirmed profile/connection cleanup, D1 showed zero saved
records/preferences and no pending cleanup, and the former record required
sign-in. Second-owner isolation, password recovery and native-host checks remain
pending. The latest full quality gate passed 246 unit/integration tests and 82
browser cases. See the production runbook for evidence.

## Quality evidence

The latest local `pnpm check:all` passed: 246 unit/integration tests across
29 files and 82 Chromium desktop/mobile cases, strict types, zero-warning lint,
formatting, architecture/policy checks and production builds. Coverage was
99.64% lines, 97.22% branches, 98.95% functions and 98.24% statements, with every
per-file floor retained.

[Linux CI run 39655716717](https://github.com/steven-khimba/aiwards/actions/runs/39655716717)
passed the full gate and both WebKit cases at `d459b68`, which includes the
production export and account-form fixes. Linux WebKit and Chromium mobile are
not native ChatGPT iOS verification.

## Final live test progress

On 21 October, a fresh read-only production preflight passed all endpoint,
discovery, descriptor, privacy-fact and byte-equivalent resource checks. Only the
review video URL remained pending. Separate live Node-fetch probes confirmed
that unauthenticated list, saved-record read and account export calls returned
OAuth challenges with no private export payload. A foreign Origin returned 403.
These checks do not prove authenticated cross-owner isolation.

A live tail observation captured the deployed five-minute cleanup cron with
outcome `ok` and zero exceptions. The subsequent aggregate D1 count showed zero
pending deletions. No failed provider job was injected into production; durable
retry behavior remains covered by integration tests, not a live failure drill.

The currently installed ChatGPT “AI Ireland” developer plugin still points to
staging and its primary connection reports an authentication update is required.
A separate “AI Ireland Production” custom MCP plugin was created with owner
approval using the real production URL, mixed guest/OAuth access and discovered
CIMD/default scopes. Guest connection succeeded. Its first desktop ChatGPT
response stalled with “This response couldn’t load”; reloading recovered the
illustrated welcome widget. Selecting Personal then opened the illustrated
confidence screen inline. This is a recovered desktop rendering check, not a
clean first-load pass or native iOS evidence.

The owner selected their personal AI Ireland account for remaining authenticated
tests. The browser's saved password was rejected once; manual sign-in or signup
is pending. No personal-account authenticated test or deletion is claimed.

## Recorded walkthrough draft

On 21 October, actual production ChatGPT desktop interactions were captured as
screenshots and assembled into a clearly labelled time-lapse MP4 at
`dist/submission/live-walkthrough/ai-ireland-production-walkthrough-draft.mp4`.
Native recording controls did not respond; this is not continuous screen video.
The capture log is `frames.json` in the same directory. Nothing was uploaded.

The draft shows the six explicit personal answers, completed guest saving,
Building result and expanded plan; company unknown/skipped evidence with
provisional, single-respondent guidance; privacy/GDPR controls; disabled blank and
uppercase deletion followed by owner-approved lowercase deletion and receipt;
and an explicit text-only correction. Conversational negative cases refused
unsupported Leading claims and bypassing deletion confirmation and described the
ownership boundary. These responses do not prove runtime cross-owner isolation
or restricted-pattern validation. A labelled production standalone-browser supplement shows guest export controls
and successful private recovery; the recovered single-record payload was verified
identical without filming its key or contents. On 22 October the owner approved deletion of that additional
fixture. The deletion receipt succeeded; restoring the old key and exporting
returned an empty assessments array (zero records), not the deleted fixture.
The UI accepts the key locally; this is verified absence of recoverable data,
not a claim that the input itself is rejected. The authenticated chapter shows the login
requirement, not a successful account flow. Do not submit this draft as complete.

The owner reported that the production plugin works on their iPhone. This is
owner-reported evidence, not an agent-recorded native iOS walkthrough. A stale
Auth0 recovery session errored; a fresh session reached Check Your Email for the
owner's personal address. Delivery, reset completion and account existence are
not established by that generic response. The new password requires owner entry.

## Prepared submission material

- Canonical listing, three starter prompts, release notes, five positive and
  three negative review cases in `plugin/submission.json`.
- Self-contained square SVG containing the official logo without remote assets.
- Draft plugin ZIP builder, setup/personalisation skills and production metadata.
  Credentials, private recovery keys and reviewer passwords are excluded.
- Reviewer-access worksheet and chaptered walkthrough instructions.
- Read-only submission preflight and a synthetic staging demo recorder that
  erases only its own disposable guest fixtures.
- Neutral learning suggestions without paid-training upsells in the plugin flow.

The earlier 56-second staging demo is not production or native-host evidence and
is not the complete review walkthrough. Existing preparation archives may predate
this launch; regenerate them before use. No final package was uploaded, no domain
challenge was completed and no policy attestation was made.

The review branch is [PR #1](https://github.com/steven-khimba/aiwards/pull/1).

## Regeneration

```sh
pnpm package:plugin --origin https://mcp.aiireland.ie --publisher "AI Ireland" --email mark@aiireland.ie --draft
pnpm check:submission --network --output dist/submission/production-preflight.json
```

The draft is `dist/ai-ireland-plugin-draft.zip`. Packaging does not establish
publication readiness. The bare Agent Plugins MCP schema currently conflicts
with OpenAI's documented mixed/CIMD extension; actual portal validation remains
required, as recorded in [conformance evidence](../openai-conformance.md).

## Remaining actions

1. Complete email-verification link/password-recovery and second-owner isolation
   tests. The disposable website login/save/history/export/deletion flow passed;
   actual ChatGPT production account linking and native-host behavior remain pending.
2. Configure monitored production probes/alerts. The deployed cleanup schedule
   has now been observed succeeding; live provider-failure recovery is not claimed.
3. Complete OpenAI individual verification, reviewer access and the production
   domain challenge using the actual portal requirements.
4. Complete ChatGPT desktop/Codex and native iOS checks, including initial loading,
   then record and host the complete reviewer walkthrough.
5. Regenerate and validate the final package in an eligible OpenAI project,
   provide credentials only in the secure portal, make truthful attestations
   and submit. Publish only after approval.

Owner credentials, identity verification and attestations require participation;
none are inferred from public deployment or local tests.

## Backend test accounts and refreshed evidence — 22 October 2026

At the owner's request, three dedicated password identities were created through
Auth0's documented `/dbconnections/signup` API in `AI-Ireland-Production`: a
retained reviewer, an isolation fixture and a disposable deletion fixture. All
three creation responses succeeded. Passwords are unique and kept in a local
owner-only file outside the repository; no management permission was expanded.
Email verification remains false; the reviewer login succeeded without a code or
MFA step. The isolation identity has now completed its browser test; the deletion
identity has signed in and saved one synthetic company assessment.

Fresh production-browser captures show the current six-question personal flow,
v2 Building plan, privacy controls, guest save, reviewer login with initially
empty history, explicit linking and reopening full saved answers. The first guest
save in the existing browser session failed; installing a new isolated fixture
recovery key through the privacy UI and retrying succeeded. The unsuccessful
attempt remains labelled in the evidence rather than being concealed.

The reviewer export is now verified: Chrome completed the download on 22 October,
and the JSON contains the correct reviewer identity, one synthetic assessment and
no password. The earlier download-event timeout did not establish an application
failure; inspecting Chrome Downloads located the completed current file.

A second identity signed in with empty history and requested the reviewer's known
saved-result URL. The server returned only `Assessment unavailable.` A third,
disposable identity has signed in and explicitly saved one synthetic company
assessment. After action-time owner confirmation, exact lowercase `delete`
completed deletion. The UI confirms removal of the sign-in profile and saved data
and revocation of access. The old session cannot open the saved result. A read-only
production D1 query confirms zero rows for the deleted fixture and one row for
the retained reviewer result. The form also rejects uppercase `DELETE`.
Fresh native-host checks remain pending. The walkthrough must retain these
limitations and must not be represented as a full completed submission video.

The refreshed MP4 is
`dist/submission/latest-walkthrough/ai-ireland-walkthrough-updated-draft.mp4`:
1600×1000 H.264 with no audio. Its generated `video-evidence.json` records the
current duration and frame count, alongside 41 dated historical ChatGPT/recovery
captures. Intro,
chapter and closing cards explicitly distinguish the capture types and remaining
gates. It is an annotated screenshot time-lapse, not continuous screen recording
or a complete eight-case submission walkthrough. No review-video URL has been
added to the plugin metadata.

The post-deletion quality run passed formatting, lint, types, architecture, policy,
coverage and production builds. Browser tests passed 79 cases; three were
interrupted by local `ENOSPC` errors while writing screenshots/traces. After
removing regenerable task artifacts, `pnpm test:e2e --last-failed --workers=1`
passed all three interrupted cases. The aggregate browser result is 82 passing
cases; the initial `check:all` process itself exited nonzero due to disk space.

## Latest publication preparation — 22 October 2026

This update supersedes the pending desktop-host, video-hosting and interrupted
quality-gate notes above. A fresh ChatGPT desktop check completed the company
assessment, private guest save and full plan. Refreshing the installed custom
connection's tools resolved question fetching. Initial component mounting still
required one Retry in two fresh conversations; its root cause is unconfirmed.
Dedicated reviewer OAuth and authenticated MCP history returned the retained
reviewer record. Native iOS acceptance remains pending.

The complete `pnpm check:all` run now exits successfully: 269 unit/integration
tests and 82 browser tests, alongside formatting, strict lint/types, architecture,
policy, coverage and production builds. No thresholds were reduced.

Production version `bc4fd65a-1898-479c-9e8b-978d9861c5a8` adds the review video
asset. The public MP4 URL is
<https://aiireland.khimba.ai/review/ai-ireland-walkthrough-20261022.mp4>.
HTTP 200, video/mp4 and a SHA-256 match to the local 2,989,242-byte file were
verified. The video is a 475-second annotated screenshot time-lapse. It includes
25 current website, 10 fresh desktop ChatGPT and 41 historical frames. It does
not establish current native iOS acceptance.

The updated package was uploaded to the existing AI Ireland plugin, creating
draft `appsub_6ada5e6858f4819189d4c9568ab743e5`. Both skill checks passed.
The portal reports a non-blocking category-confidence finding for Productivity.
MCP remains configured and domain verified, with no MCP scan findings. Final
legal attestations and submission are pending; this is not directory publication.

## Loading investigation update — 22 October 2026, evening

Production currently runs `8c5e2c30-c239-4a0b-8375-d3fee378da14`, with the shared
connection gate and bounded handshake/read recovery. The video and uploaded
submission draft predate this runtime; they have not been refreshed in this
investigation.

Two fresh Chrome tabs opened only through native controls mounted the same
stored illustrated welcome first time. A fresh DOM-controller-created tab failed
again, while a native-loaded tab still worked after later controller attachment
and reload. This qualifies earlier desktop failures: the 20.01-second stalled
sandbox navigation is strongly associated with the initial browser-controller
lifecycle. It is not evidence of a confirmed production application defect or
proof that the historical native iPhone symptom has been fixed.

A new account-linked execution is separately blocked by an expired connection.
ChatGPT's Reconnect uses its documented public OAuth client metadata URL, which
returned HTTP 404 in direct and native-browser checks. No verification bypass,
registration-mode change or new deployment was made. See the
[detailed investigation](../debugging/ios-widget-loading.md) and
[unsent support draft](../debugging/chatgpt-loading-support.md).

Fresh account-linked execution and independent native iPhone first-open evidence
remain required. Final legal attestations and submission remain pending.

The latest `pnpm check:all --workers=1` completed successfully with 290
unit/integration tests and 86 browser cases; all strict quality and coverage
gates passed. The log is `/tmp/ai-ireland-native-control-check.log`.

## OAuth metadata outage recovery — 22 October 2026, 21:00 UTC

The package now explicitly selects supported Dynamic Client Registration and
the production `/oauth/register` endpoint. The existing Worker already supports
this flow, so production version remains `8c5e2c30-c239-4a0b-8375-d3fee378da14`.
The updated ZIP was uploaded to the existing draft; its MCP settings show the DCR
configuration. The portal nevertheless retained its earlier CIMD client during
reconnect. OpenAI's metadata URL recovered from 404 to 200 during testing, allowing
that portal authorization to complete. Do not claim the portal's actual client
was migrated to DCR merely because its displayed JSON changed.

A separate **AI Ireland Production (DCR)** custom connection was configured through
ChatGPT's explicit DCR selector and completed live authorization with a registered
client and S256. Its Primary account is connected and private preferences load.
This connection avoids the unavailable metadata dependency. Existing connection
entries and saved assessments were not deleted.

After OpenAI's metadata endpoint recovered, the original **AI Ireland Production**
entry was also reauthenticated and its authentication-update requirement cleared.
Its private assessment preferences loaded successfully. Its existing client still
uses CIMD; use the explicitly configured DCR entry to
avoid that metadata dependency.

Network submission preflight and `pnpm check:all --workers=1` passed, including
291 unit/integration and 86 browser tests. Full log:
`/tmp/ai-ireland-dcr-check.log`. Native iPhone first-open acceptance, legal
attestations and final submission remain separate pending checks.

## Final submission form prepared — 22 October 2026, 21:07 UTC

Rechecked the official submission guidance and the live portal at the owner's
request to publish. Production network preflight passed again, and the public
walkthrough returned HTTP 200 with `video/mp4`. The existing review form contains
the dedicated reviewer login details, all supported countries, five complete
positive cases, three complete negative cases, the walkthrough URL and release
notes that disclose the remaining host-verification limitations. Saved those
details before opening the final submission form.

The portal has no blocking submission errors. Its only displayed finding is the
non-blocking category-confidence warning. The final six legal/policy attestations
remain unchecked pending the owner's explicit action-time confirmation, requested
through the approval question. The draft is still **Not submitted** and
**Not published**. Screenshot:
`dist/submission/evidence/final-submission-attestations.png`.
OpenAI review and approval must precede the separate Publish action.
