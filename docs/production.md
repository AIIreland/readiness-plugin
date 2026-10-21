# Production environment

## State and resources

Infrastructure was provisioned and the Worker deployed on 19 October 2026.
Production uses a separate Worker,
database, OAuth KV namespace, cleanup Durable Object namespace and session secret.
It contains no copied staging accounts, assessments, OAuth grants or recovery keys.
Public ingress remains disabled until the prerequisites below are complete.

| Resource           | Production value                                          |
| ------------------ | --------------------------------------------------------- |
| Configuration      | `wrangler.production.jsonc`                               |
| Cloudflare account | `d015181a46d41c84d1826adfa15fb00b`                        |
| Worker             | `ai-ireland-production`                                   |
| Intended origin    | `https://aiireland.khimba.ai`                             |
| D1 database        | `ai-ireland-production`                                   |
| D1 ID              | `bf0638c2-ab6f-4af4-aa88-6503e73f911e`                    |
| D1 jurisdiction    | `eu`, confirmed by the API; current primary region `EEUR` |
| OAuth KV ID        | `66cb783e575f45f19f6bf1e80c2e5d22`                        |
| Cleanup binding    | `ACCOUNT_CLEANUP`, SQLite class `AccountCleanup`          |
| Cleanup namespace  | `a9edd503f408465fab0f6c98f4dac09a`                        |
| Cleanup schedule   | Every five minutes                                        |
| HTTP ingress       | No custom routes; workers.dev and preview URLs disabled   |

The active Worker version is `80699692-dfdd-4052-8dc7-4222720041c0`, deployed on
21 October at 12:34 UTC. Wrangler's deployment history confirms 100% traffic on
this version. The deployment retains both rate-limiting bindings, the production
storage bindings, five-minute cron,
disabled workers.dev/preview access and absence of production custom domains or
zone routes. A fresh `SESSION_SECRET` is installed. On 21 October, a separate
production Auth0 client secret was installed. Its public domain/client ID and
publisher Steven Kearney/support@khimba.ai are now deployed on the closed Worker,
as recorded below. Public launch and OpenAI verification remain separate;
this is not a public launch.

All five D1 migrations have been applied, with none pending. Initial aggregate
queries confirmed zero account assessments, guest assessments and pending account
cleanups. The initial Time Travel bookmark is
`00000000-00000014-00005109-a184c402b3cb052eb5fd731e0d5f14f6`. This confirms a
recovery point, not a completed restore rehearsal. D1 supports seven days of
recovery on Workers Free or thirty days on Paid; account plan verification remains
pending. Do not promise a longer recovery window than the active plan supports.
See [Cloudflare Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/).

EU jurisdiction applies to D1 only. Worker execution and OAuth KV remain global;
this is not evidence of EU-only processing for the complete service. Raw invocation
logs and application analytics are disabled. Cloudflare aggregate Worker metrics
remain available without storing raw request URLs through Workers Logs.

## Verification evidence

`pnpm check:all` passed on 19 October 2026 after the failure repairs: 242
unit/integration tests across 29
files and 68 browser cases, along with the configured type, lint, formatting,
dependency, coverage and production-build gates. Coverage was 99.64% lines,
97.20% branches, 98.95% functions and 98.24% statements; per-file gates passed.
The new rate-limiting module has 100% coverage on all four metrics. A local
Cloudflare runtime smoke test verified 120 requests reached the unauthenticated
guest endpoint, the next five returned 429 with `Retry-After: 60`, and health
remained 200. No assessment or identity data was created by that probe.

The first rerun failed while writing a browser screenshot because the Mac ran out
of disk space. Obsolete generated test artifacts were removed. The next run
exposed reuse of another project's server on port 8787. Browser tests now start
their own Worker on port 18787 and refuse to reuse an existing server; all 68
cases subsequently passed. Available disk space remains low and needs monitoring.

[Linux CI run 39070139253](https://github.com/steven-khimba/aiwards/actions/runs/39070139253)
passed both WebKit cases for the previously deployed application code at
`5ec7d39`; the later `c0b2d3d` commit changed staging documentation only. This is
not Linux CI evidence for the new rate-limit/test-runner changes. Current Linux
WebKit and actual ChatGPT/Codex host checks remain separate launch checks.

Production HTTP/authentication checks have not run because ingress is disabled.
The staging workers.dev health endpoint still responds successfully. The
`aiireland.khimba.ai` hostname remains attached to staging temporarily. Its earlier
TLS handshake failure cleared once Cloudflare issued the certificate: HTTPS
verification succeeded at 18:27 UTC on 19 October 2026. The hostname now returns
HTTP 403 because staging only accepts its configured workers.dev origin. This is
not a successful production health check; transfer the domain only after the
remaining launch requirements are complete. The Cloudflare zone reports active.
Neither DNS activation nor deployment
success establishes end-to-end production readiness.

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
application settings were not changed. No users were copied, created or deleted.
Google development keys remain a staging feature and are not used by this
production client.

Remaining authentication work:

1. Approve and apply only `read:users` and `delete:users` Client Access permissions
   for `https://dev-54lp7iowe62el7yt.eu.auth0.com/api/v2/`. The application currently
   has no Management API client grant; owner confirmation is pending. Auth0
   applies these permissions tenant-wide, including other applications' users.
   Separate client/database settings do not constrain that provider grant.
   Application ownership checks constrain normal calls, but credential compromise
   could affect every user in this shared tenant.
2. Configure production email delivery for verification and password recovery.
   The support forwarding address is not an outbound email provider. Add Google
   only with publisher-owned Google OAuth credentials.
3. Verify actual login, profile export and erasure with dedicated disposable
   accounts, including another unaffected owner. The closed Worker deployment
   has applied the domain/client ID and retained separate production session/client
   secrets. A tenant tag or client configuration alone is not end-to-end
   authentication evidence. The full local gate passed 245 unit/integration tests
   and all 80 Chromium browser cases before this deployment; coverage remains
   99.64% lines and 97.22% branches with all per-file floors intact. The production
   Wrangler dry-run also passed. Public ingress remains disabled.
4. Complete OpenAI individual identity verification for Steven Kearney. The local
   privacy/terms/support pages now identify the individual provider and contact;
   verify the final production pages and operational privacy arrangements before launch.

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

The prepared account-owned token, `AI Ireland Production Auth0 SMTP`, has only
Email Sending Edit (shown as Email Sending Write by the new token editor), with
expiry 21 October 2027. It has not yet been created: owner confirmation is pending
for creation, transfer only into Auth0, and one test to steven@khimba.ai. The
permission applies across the account's onboarded sending domains; it cannot be
represented as a khimba.ai-only credential. It includes no DNS, Worker, billing or
identity-management grants. Rotate before expiry and update Auth0 privately.

The intended Auth0 SMTP configuration is host `smtp.mx.cloudflare.net`, port
465 with implicit TLS, username `api_token`, From
`AI Ireland <support@khimba.ai>`, and that dedicated token as the password. No
secret belongs in source, a command argument, a ZIP or a screenshot. Auth0's
provider configuration is tenant-wide, including the existing staging/Maths
applications, not limited to this new production client. Activation, authenticated
SMTP delivery and actual verification/password-reset flows remain pending.
See [Cloudflare SMTP](https://developers.cloudflare.com/email-service/api/send-emails/smtp/)
and [Auth0 SMTP configuration](https://auth0.com/docs/customize/email/smtp-email-providers/smtp-server).

The full local quality gate passed again after this documentation update: 245
unit/integration tests and all 80 Chromium browser cases, with the existing
coverage and architecture requirements unchanged. No application source or
deployment configuration changed in this email-preparation step.

## Launch procedure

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

## Operations required before public ingress

These are launch requirements, not claims that alerts are already installed.
The alert recipient and the domain's final production route are still pending.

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
- Verify the five-minute cleanup trigger fires. Query only the count of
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
