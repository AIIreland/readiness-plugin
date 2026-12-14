# Production environment

## AI Ireland production target

Use [the cutover guide](ai-ireland-cutover.md) for https://mcp.aiireland.ie/mcp. Keep the existing service active until verification succeeds. The previous deployment evidence below applies only to Khimba.

## State and resources

Infrastructure was provisioned and the Worker deployed on 19 October 2026.
Production uses a separate Worker,
database, OAuth KV namespace, cleanup Durable Object namespace and session secret.
It contains no copied staging accounts, assessments, OAuth grants or recovery keys.
At the owner’s request, public ingress was enabled on 21 October 2026.
The production website and guest assessment are live; signed-in lifecycle checks
and the remaining operational/submission checks below are not complete.

| Resource           | Production value                                          |
| ------------------ | --------------------------------------------------------- |
| Configuration      | `wrangler.production.jsonc`                               |
| Cloudflare account | `d015181a46d41c84d1826adfa15fb00b`                        |
| Worker             | `ai-ireland-production`                                   |
| Public origin      | `https://aiireland.khimba.ai`                             |
| D1 database        | `ai-ireland-production`                                   |
| D1 ID              | `bf0638c2-ab6f-4af4-aa88-6503e73f911e`                    |
| D1 jurisdiction    | `eu`, confirmed by the API; current primary region `EEUR` |
| OAuth KV ID        | `66cb783e575f45f19f6bf1e80c2e5d22`                        |
| Cleanup binding    | `ACCOUNT_CLEANUP`, SQLite class `AccountCleanup`          |
| Cleanup namespace  | `a9edd503f408465fab0f6c98f4dac09a`                        |
| Cleanup schedule   | Every five minutes                                        |
| HTTP ingress       | Custom Domain enabled; workers.dev/preview URLs disabled  |

The active Worker version is `cbf302ad-681d-40f3-9f10-a630ee88ab8b`, deployed on
22 October at 15:50 UTC with 100% traffic rechecked through Wrangler. It includes
the guest-transfer/recovery fixes, consistent official logo, v2 checking safeguard,
matching recommendation topics, archive audio corrections and standalone mobile
spacing fix documented in [architecture evidence](architecture.md).

Commit `88d913a` passed local `pnpm check:all` and
[Linux CI 39807207031](https://github.com/steven-khimba/aiwards/actions/runs/39807207031):
269 unit/integration tests, 82 Chromium browser cases and two additional WebKit
cases. The production dry-run passed. Live read-only checks confirmed health,
preview and legal/support routes, default v2 questionnaires, the checking safeguard
on both tracks, explicit v1 replay and recommendation/topic consistency. The
affected archive example retained its HTTPS recording source without the invalid
parent audio URL; browser DOM inspection confirmed the same. Audio playback and
native ChatGPT iOS were not established by these checks.

The pre-release Time Travel bookmark query was rejected by Cloudflare with an
authentication error, so no fresh bookmark was captured. This release made no
database migration or record mutation. Once v2 results have been saved, rollback
must retain v2 contract support; the preceding v1-only Worker cannot read/export
those records. Prefer a compatible forward fix and never rewrite historical
assessments to make an older Worker accept them.

The initial public launch used version `8edd1ab0-3128-4531-b22e-8d145175d6a8` on
21 October at 12:58 UTC. The Custom Domain
`aiireland.khimba.ai` was transferred from staging to production by the deployment.
The configuration declares the exact hostname and zone ID; workers.dev and
preview URLs remain disabled. Both rate-limiting bindings, production storage,
five-minute cleanup cron and existing session/client secrets were retained.
Staging remains reachable through its existing workers.dev address.
Public launch does not establish OpenAI approval or completed account verification.

Six D1 migrations have been applied, including guest-transfer protection in 0006. The latest no-pending check is recorded in architecture evidence. Initial aggregate
queries confirmed zero account assessments, guest assessments and pending account
cleanups. The initial Time Travel bookmark is
`00000000-00000014-00005109-a184c402b3cb052eb5fd731e0d5f14f6`. This confirms a
recovery point, not a completed restore rehearsal. D1 supports seven days of
recovery on Workers Free or thirty days on Paid; the dashboard confirmed Workers Paid on 21 October. This is not a completed
restore rehearsal; recovery must preserve deletion history.
See [Cloudflare Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/).

EU jurisdiction applies to D1 only. Worker execution and OAuth KV remain global;
this is not evidence of EU-only processing for the complete service. Raw invocation
logs and application analytics are disabled. Cloudflare aggregate Worker metrics
remain available without storing raw request URLs through Workers Logs.

## Verification evidence

`pnpm check:all` passed on 21 October with the production hostname configuration:
245 unit/integration tests across 29 files and 80 Chromium desktop/mobile browser
cases, strict types, zero-warning lint, formatting, architecture/policy checks,
coverage and production builds. Coverage was 99.64% lines, 97.22% branches,
98.95% functions and 98.24% statements; all per-file floors passed. The production
Wrangler dry-run passed before deployment. Available local disk remains low.

[Linux CI run 39601202080](https://github.com/steven-khimba/aiwards/actions/runs/39601202080)
passed the full gate and both WebKit cases for commit `9e56363`. The later launch
configuration has local-gate evidence above; do not attribute that CI run to it.
Neither Chromium nor Linux WebKit establishes native ChatGPT iOS compatibility.

Live production verification on 21 October:

- HTTPS `/health` returned 200. Privacy, terms and support returned 200, and OAuth
  discovery, MCP descriptors and byte-equivalent preview/resource delivery passed
  the read-only submission preflight. Its sole pending result is the complete
  reviewer-accessible video URL.
- The illustrated production preview opened successfully in Chrome with working
  Sign in and My assessments links.
- Synthetic personal and company guest assessments evaluated, saved and exported.
  Repeated idempotency keys produced two records total, with no duplicate writes.
  Another random guest key could not read them; exports used `no-store`.
- Uppercase deletion confirmation was rejected; exactly `delete` erased the test
  records. Exports were empty afterwards, and a later valid save using a deleted
  key returned 403. The initial smoke harness incorrectly expected 409; source
  inspection confirmed the unauthorized tombstone response is 403. Only the
  harness expectation changed; application behavior was not changed.
- All synthetic guest records created by these probes were erased in cleanup.
- The owner created a disposable account through the dedicated Auth0 signup page.
  Real browser login, saving a six-answer synthetic personal assessment, history
  and reopening its full answers/action plan passed. Cloudflare confirmed delivery
  of the actual Auth0 signup verification email. Verification-link completion and
  password recovery are not established by delivery alone.
- The account export failed before contacting Auth0: Cloudflare's runtime rejects
  `fetch` with `redirect: 'error'`. A minimal local workerd probe reproduced the
  exact TypeError; `redirect: 'manual'` succeeded. Both Management API requests
  now use manual redirects and reject non-success responses, so credentials are
  never forwarded to a redirect destination. Regression tests cover token and
  profile/deletion redirects. Production version
  `4bb60f06-ddcf-4ea3-a248-5aebd462380b` contains this fix and removes temporary
  diagnostics. The real browser downloaded `ai-ireland-data.json` (5,541 bytes).
  Its JSON matched the disposable account and contained the expected saved record,
  all six answers, synthetic task label, Building result, identity, preferences,
  connections and retention details. The automation download waiter timed out,
  but the actual completed file in Downloads was read and validated.
- The owner approved permanent deletion of the disposable account. The first
  browser submission was safely rejected because the account page's `no-referrer`
  policy caused Chromium to send `Origin: null`. A desktop/mobile regression
  reproduced this. Account pages now use `same-origin`; the server's strict Origin
  comparison and typed `delete` requirement remain unchanged, and external sites
  receive no referrer. Production version
  `e09ed96e-0565-418a-832c-c051df4c90b1` contains the fix.
- The retried deletion returned the completed receipt: saved data and Auth0
  sign-in profile removed, connected access revoked. A direct owner-scoped D1
  check found zero assessments, zero preferences, authorization version 1 and
  pending cleanup 0. The former record URL requires sign-in after deletion.
  This verifies browser logout and cleanup completion, not replay of a captured
  old token or second-owner isolation. The owner's downloaded JSON remains on
  their Mac; minimal security markers and recovery retention still apply.

The export-fix quality run passed formatting, zero-warning lint, types,
architecture, policy, 246 unit/integration tests and production builds. Coverage
remained 99.64% lines, 97.22% branches, 98.95% functions and 98.24% statements.
Of 80 browser cases, 78 passed initially; two failed only while writing screenshots
because the local disk was full. After removing generated Wrangler temporary
builds, both affected mobile website cases passed on a targeted rerun. This was
not an uninterrupted green `check:all` run; no thresholds or tests were relaxed.

The subsequent form-origin fix passed the complete `pnpm check:all` gate without
retries: 246 unit/integration tests and 82 desktop/mobile browser cases, including
the new real-browser Origin regression. Coverage thresholds remain unchanged.

The prelaunch D1 Time Travel bookmark was
`000001fd-00000000-0000510b-49e3f758f2f4e7b4c64b4ade4b16d3ae`.
This records a recovery point only, not a restore test. Staging health still
returned 200 after the hostname transfer. Deployment and public discovery do not
establish end-to-end authentication or native-host readiness.

## Authentication and publisher prerequisites

Auth0 administrator access was restored on 21 October 2026 through the previously
authorized GitHub login. The Free team has reached its tenant limit. The owner
explicitly chose to promote the existing tenant instead of buying additional
capacity. Its environment tag now visibly shows **Production**, with its existing
immutable hostname `dev-54lp7iowe62el7yt.eu.auth0.com` and region EU-2. No plan
upgrade or new tenant was created. The `dev-` hostname does not prevent the
production designation.

The tenant also hosts AI Ireland Staging, Leaving Cert Maths — staging and a
Default App. This supersedes the earlier separate-tenant plan: it is not tenant
isolation. A separately approved `AI Ireland Production` Regular Web Application
was created with client ID `9KIuiNl0k5UpXYo0lwe0B2r2Dtyra8PS`. It has only callback
`https://aiireland.khimba.ai/auth/callback`, logout URL
`https://aiireland.khimba.ai/`, Authorization Code and Client Credentials grants,
RS256 and Client Secret (Post). Implicit and Refresh Token grants are disabled.
The secret was installed only in the production Worker through Wrangler input;
the temporary transfer file was removed and its value was not printed or committed.

The new `AI-Ireland-Production` database connection (`con_N5mIMoWwyr3C5gCh`)
uses unique email identifiers and passwords, with improved brute-force protection.
It is enabled only for the production client; its application list shows staging,
Default App and Leaving Cert Maths disabled. The production client has the shared
default database and Google connection disabled. Existing staging and Maths
application settings were not changed. No users were copied. The owner created a
new disposable production account and real sign-in was verified.
Google development keys remain a staging feature and are not used by this
production client.

Remaining authentication work:

1. The owner approved exactly `read:users` and `delete:users` Client Access
   permissions for `https://dev-54lp7iowe62el7yt.eu.auth0.com/api/v2/`. The grant
   was created on 21 October and reloaded successfully: Auth0 shows 2 / 280
   permissions, with only those two scopes selected. Grant ID is
   `cgr_s8AwULKnTw8G6oI2`. Auth0 applies these permissions tenant-wide, including
   other applications' users.
   Separate client/database settings do not constrain that provider grant.
   Application ownership checks constrain normal calls, but credential compromise
   could affect every user in this shared tenant.
2. Actual signup verification-email delivery is confirmed. Complete the
   verification-link and password-recovery checks using the saved provider below. Add Google only with publisher-owned Google
   OAuth credentials.
3. Login, account save/history, record reopening, full JSON export and disposable
   account erasure are verified. Finish isolation checks with another unaffected
   owner and any additional host-specific authentication tests. Public ingress is enabled.
   The local quality gate, dry-run and guest checks above do not substitute for
   these signed-in checks.
4. Complete OpenAI individual identity verification for Steven Kearney. The local
   privacy/terms/support pages now identify the individual provider and contact;
   review operational privacy arrangements and complete the remaining publication checks.

`SESSION_SECRET` must be unique to this Worker and at least 32 random characters.
Verify secret names with `pnpm exec wrangler secret list --config wrangler.production.jsonc`.
Do not rotate an established session secret on every deployment: it invalidates
browser login transactions and signed continuations. No model API key is needed.
The OpenAI domain challenge is supplied separately by the submission portal.

### Cloudflare outbound email setup

The owner selected Cloudflare Email Sending instead of the earlier proposed
Resend signup. No Resend account was created. The Cloudflare dashboard confirms
Workers Paid is the current plan, with no upgrade performed. `khimba.ai` already
shows Email Sending Enabled and DNS Configured; its existing sending records
were reused without DNS changes. The observed account quota is 200 messages per
day. The [current pricing](https://developers.cloudflare.com/email-service/platform/pricing/)
includes 3,000 outbound messages per account/month, then USD 0.35 per 1,000;
account usage and daily limits are shared with other senders.

Email preview was enabled on khimba.ai and has now been disabled before any
Auth0 test messages, so authentication-message bodies are not newly retained in
that dashboard preview. This does not erase historical messages or eliminate
Cloudflare/Auth0 delivery and security logs. Incoming support forwarding and
existing SPF/DKIM/DMARC records remain unchanged.

With the owner's explicit approval, the account-owned token
`AI Ireland Production Auth0 SMTP` was created and saved only in Auth0. Its public
token ID is `975a6a1b0eb18177f088c8be18931209`; expiry is 21 October 2027. It has only
Email Sending Edit (shown as Email Sending Write by the new editor). The permission
covers this account's onboarded sending domains, not khimba.ai alone; it includes
no DNS, Worker, billing or identity-management grants. Rotate before expiry and
update Auth0 privately. The credential value was not printed or committed, and
its temporary restricted test file was removed.

Auth0's saved and enabled SMTP provider uses `smtp.mx.cloudflare.net`, port 465
with implicit TLS, username `api_token` and From `AI Ireland <support@khimba.ai>`.
This provider is tenant-wide, including staging/Maths applications, as disclosed
and approved. The forwarding aliases were not changed.

An authenticated TLS SMTP check to the approved owner alias `steven@khimba.ai`
was accepted, and Cloudflare's activity log subsequently showed **Delivered**
for “AI Ireland SMTP setup check - 21 October 2026”. Auth0's dashboard test actions
were logged, but no corresponding dashboard-test delivery was confirmed. Later,
Cloudflare confirmed **Delivered** for the actual Auth0 “Verify your email” message
sent to the owner's disposable signup alias. Verification-link completion and
password recovery remain separate pending checks.
See [Cloudflare SMTP](https://developers.cloudflare.com/email-service/api/send-emails/smtp/)
and [Auth0 SMTP configuration](https://auth0.com/docs/customize/email/smtp-email-providers/smtp-server).

## Deployment and remaining verification procedure

1. Complete identity, publisher and operational prerequisites, including alerts
   and edge rate limits below. Run the full CI gate and Linux WebKit checks.
2. Run `pnpm check:all`, then
   `pnpm exec wrangler deploy --dry-run --config wrangler.production.jsonc`.
3. Verify Cloudflare's active `khimba.ai` zone and certificate readiness. Transfer
   the existing `aiireland.khimba.ai` Custom Domain from staging to production and
   declare it in production's `routes` with `custom_domain: true` and zone ID
   `e0f39ef35dd80baa44a0b1485eaa1bde`. Keep workers.dev/preview URLs disabled.
4. Apply new additive migrations with
   `pnpm exec wrangler d1 migrations apply ai-ireland-production --remote --config wrangler.production.jsonc`,
   then deploy with `pnpm exec wrangler deploy --config wrangler.production.jsonc`.
5. Verify HTTPS health, website, privacy, terms, support, OAuth discovery and
   anonymous MCP initialization/list/evaluation/resource reads. Verify both tracks
   and confirm only the rendering tool links UI resources.
6. Run synthetic guest save/retry/export/wrong-key/deletion tests; verify delayed
   saves cannot restore deleted data. Complete account login/linking/history/export/
   deletion checks and actual ChatGPT/Codex checks separately.

Production begins empty. Staging remains available at its workers.dev address.
Do not silently migrate staging results or imply that its guest recovery keys
will recover records from the new production database.

## Outstanding production operations

Public ingress is enabled at the owner’s request. These remaining requirements
are not claims that external alerts are installed. The monitored alert recipient
and external probes still need configuration; the production route is live.

- Production configuration now includes Worker-scoped rate limits: 1,200 requests
  per minute for `/mcp` and `/public/tools/*`; 120 per minute for `/authorize`,
  `/oauth/*`, `/auth/*`, `/account*` and `/guest/*`. Each group has its own namespace
  and shares a source-IP budget within a Cloudflare location. Counter keys are
  HMACs, not raw IPs or credentials. Rejections return HTTP 429 with a 60-second
  retry hint and no browser challenge. Public pages, discovery and health remain
  accessible. Verify actual host traffic and 429 behavior before launch because
  host/proxy addresses can be shared. These limits are approximate abuse controls,
  not exact per-user quotas. See [Cloudflare's binding semantics](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
- Configure an external `/health` probe every five minutes, alerting after three
  consecutive failures. Record status and duration only, with a monitored recipient.
- Monitor aggregate Worker errors, request volume and latency. Alert on sustained
  5xx rates above 1% with at least 100 requests in five minutes, and investigate
  authentication failures without logging cookies, query strings, tokens or answers.
- The five-minute cleanup trigger was observed live on 21 October with outcome
  `ok`, zero exceptions and a subsequent pending-deletion count of zero. This does
  not establish recovery from a live provider outage. Query only the count of
  `account_state WHERE pending = 1`; alert if it stays nonzero across three checks.
  Repair identity permissions/provider availability and let scheduled cleanup retry.
  Never clear pending/version/tombstone markers to silence an alert.

## Rollback and recovery

Record the active Worker version, config and D1 bookmark before each release.
Roll back Worker code/config to a known compatible version; do not roll back D1
data merely to undo a code release. Retain the cleanup coordinator and all guest
and account ownership checks. Stop public ingress if no compatible version exists.

For a database incident, disable ingress and pause cleanup before a restore.
Preserve the latest account revocation/version state and guest deletion tombstones
in restricted incident storage, without exporting answers into logs. Rehearse the
restoration on an isolated database first. Reapply every deletion after the chosen
recovery point, confirm erased records remain absent and old tokens/keys cannot
regain access, then restore the cleanup schedule and ingress. If authoritative
deletion history is unavailable, keep the restored database inaccessible until
it is reconciled. A successful Time Travel command alone is not safe recovery.

Restrict Cloudflare/Auth0 administration and production deployment credentials to
operators who need them. Use a dedicated scoped deployment credential in CI; no
new credential, GitHub secret or unattended deployment is configured by this task.

### OpenAI portal domain challenge — 22 October 2026

Production configuration now serves the public token issued for the AI Ireland
portal draft at `/.well-known/openai-apps-challenge`. The previous value was
empty; no other plugin token was replaced. `pnpm check:all` passed with 269
unit/integration tests and 82 browser cases before deployment. No runtime source,
asset, secret, database schema or authentication scope changed in this release.

Wrangler deployed version `408f2131-6380-4314-8622-f5f3ccda3f3f` to the existing
custom domain and cleanup schedule. The live challenge returned 200 with the
exact plain-text token; health returned 200. OpenAI Platform subsequently confirmed
**Domain verified**. The read-only submission preflight passed all other checks
and retained its expected pending complete-video URL. This verifies domain
ownership, not OAuth authorization, tool scans, review approval or publication.

### Review video hosting — 22 October 2026

Worker version `bc4fd65a-1898-479c-9e8b-978d9861c5a8` was deployed successfully
with the review video at `/review/ai-ireland-walkthrough-20261022.mp4`. The build
copies the checked-in media asset into the existing static-assets directory.
The public response is HTTP 200, video/mp4, and matches the local SHA-256.
The network submission preflight passes. This deployment is separate from
OpenAI directory review/publication.

### Automatic loading recovery — 22 October 2026

Production Worker version `8c5e2c30-c239-4a0b-8375-d3fee378da14` was deployed successfully
after `pnpm check:all --workers=1` passed: 290 unit/integration tests and 86 browser
tests. The first full run had three disk-space interruptions while writing
browser artifacts; the complete serial rerun passed after clearing stale build
caches. All coverage, lint, type, format, architecture and policy gates passed.

The component waits for its shared host connection before tool calls and disables
initial controls while connecting. Transient handshake and questionnaire/plan
read failures receive at most two retries. No save or deletion is replayed.
After deployment, the production network preflight passed. A fresh desktop
ChatGPT conversation after Refresh tools still showed “Couldn’t display AI
Ireland Production” on its first open. One host Try again mounted the welcome
screen; the personal assessment, optional confidence step and first question
then loaded successfully. No assessment was completed or saved in this check.
The cause of the separate first-mount failure remains unconfirmed; this release
does not claim that it or native iOS acceptance is resolved.
