# Submission preparation status — 21 October 2026

**Production is publicly deployed. The plugin has not been submitted, approved
or published by OpenAI. The disposable website account lifecycle is verified;
production ChatGPT/iOS and the remaining recovery/isolation tests are pending.**

## Current public deployment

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
A separate “AI Ireland Production” custom MCP form is prepared with the real
production URL, mixed guest/OAuth access and discovered CIMD/default scopes. It
has not been created: action-time connection approval is pending. A new disposable
production signup is also prepared; password entry and verification require the
owner. No new account or successful production host rendering is claimed.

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
pnpm package:plugin --origin https://aiireland.khimba.ai --publisher "Steven Kearney" --email support@khimba.ai --draft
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
