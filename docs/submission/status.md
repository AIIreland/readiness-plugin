# Submission preparation status — 21 October 2026

**Draft preparation is complete locally. The plugin has not been submitted,
approved or published. Public production access is not ready.**

## Confirmed publisher

The owner selected **individual publishing as Steven Kearney**, with
**support@khimba.ai** for support/privacy requests (the newly requested forwarding address). These details are now in the
draft package and local staging/production configuration. Owner confirmation does
not establish OpenAI individual verification or verify email delivery.

## Support-address update

Cloudflare now shows support@khimba.ai as **Active**, forwarding to the same
existing verified owner inbox as steven@khimba.ai. The existing address remains
active; the catch-all remains disabled. This is an inbound alias, with no new
mailbox, login, send-as configuration or end-to-end delivery test claimed.
Current app configuration and the rebuilt draft use the dedicated support address.
The fresh local `pnpm check:all` passed **245** unit/integration tests and all
**80** Chromium cases. Coverage remains 99.64% lines, 97.22% branches,
98.95% functions and 98.24% statements, with all per-file requirements intact.
Only contact configuration and documentation changed; application code and
protocol metadata are unchanged. Staging Worker `c2748b53-6a72-4168-b6b1-d55963ecf85d`
is deployed. Live privacy/terms/support pages returned HTTP 200 with
mailto:support@khimba.ai, and the refreshed public read-only preflight passed
apart from the missing complete review-video URL. Production remains closed.
No test email or send-as configuration was performed.

## Prepared

- Canonical listing, three starter prompts, release notes, five positive and
  three negative review cases in `plugin/submission.json`.
- Self-contained square SVG containing the existing official logo, with no
  remote asset or script. Its browser-rendered preview was inspected.
- Portable plugin ZIP, with root manifests, skills and icon; no credentials,
  reviewer passwords or private recovery keys.
- Reviewer-access worksheet, chaptered walkthrough and isolated production
  Auth0 configuration template. These are preparation material, not evidence
  that access has been configured.
- Read-only submission preflight with explicit pending results; a synthetic
  staging recorder that erases only its own disposable guest fixture.
- Neutral learning suggestions in the plugin flow, without paid-service upsells.

## Latest publisher update

`pnpm check:all` passed after the public publisher/contact change: **245**
unit/integration tests and **80** Chromium desktop/mobile cases. Coverage is
99.64% lines, 97.22% branches, 98.95% functions and 98.24% statements; all per-file
requirements passed. Public routing and HTML escaping for both identity fields
are covered. [Linux CI 39590732440](https://github.com/steven-khimba/aiwards/actions/runs/39590732440)
subsequently passed the full gate and both WebKit cases for publisher-page code
at `299103f`. The later support-alias change updates contact configuration and
documentation only; it does not change that tested application code.

The staging privacy, terms and support URLs each returned HTTP 200 and identified
Steven Kearney with a steven@khimba.ai mail link. The refreshed staging preflight
passes publisher metadata and public support checks; its only local pending item
is the complete reviewer-video URL. Production still returns HTTP 403. The Mac
was locked during that earlier check; it has now been unlocked for email setup.

The 56-second demo is from the earlier staging build and remains labelled as
such; it is not new production or native-host evidence for this update.

## Earlier submission-preparation verification

The earlier submission-preparation `pnpm check:all` passed with 244 unit/integration tests across
29 files and 80 Chromium desktop/mobile browser cases. Strict types, zero-warning lint,
formatting, architecture, policy, coverage and production builds passed. Coverage
was 99.64% lines, 97.20% branches, 98.95% functions and 98.24% statements, with all
configured per-file thresholds unchanged. An earlier attempt exhausted disk
space while saving screenshots; obsolete generated test artifacts were removed
before the successful complete rerun.

The production-specific Wrangler dry-run also passed. This is build evidence,
not evidence of public production authentication or successful submission.

The review branch is [PR #1](https://github.com/steven-khimba/aiwards/pull/1).
The first Linux [run 39581334706](https://github.com/steven-khimba/aiwards/actions/runs/39581334706)
passed 67 browser cases but exhausted the archive test's shared 30-second budget
on mobile. Its trace showed fast navigation and several seconds per full-page
capture across seven routes. Commit `7a8d1af` gives each route an independent
case with the same assertions and timeout, increasing the browser total to 80;
no assertion or coverage threshold was removed. The corrected full local gate
passed all 80 cases. Linux
[run 39582930636](https://github.com/steven-khimba/aiwards/actions/runs/39582930636)
passed the complete gate at `7a8d1af`: 244 unit/integration tests, 80 Chromium
cases and both embedded WebKit cases, without browser retries. This ran on
Ubuntu 26.04.1 with Node 24. The final evidence/README changes are documentation
only. The later publisher/contact update changes public page presentation and
configuration; its fresh local gate and deployment are recorded below separately.

### Staging

Current Worker version `c2748b53-6a72-4168-b6b1-d55963ecf85d` was deployed successfully.
The [staging preview](https://ai-ireland-staging.stevenkearney.workers.dev/preview)
is available. Live read-only checks confirmed health, public policy pages,
OAuth discovery, all required tools, guest-retention facts and byte-equivalent
preview/resource HTML. Sixteen tools are advertised; only `render_assessment`
links the UI resource:

```text
ui://ai-ireland/assessment-0b516aa170d052e8bc36fff6627fe5672550499e1b5e5eccc9cd7f6e99aae13f.html
```

The refreshed staging preflight is nonzero only for the missing complete
reviewer-video URL. Name/contact metadata are present, while OpenAI individual
verification remains a separate portal requirement.
Descriptor/discovery checks do not establish actual OAuth login or host mounting.

A 56-second standalone Chromium demo completed personal and company assessments,
confirmed two saved guest records in the private export, rejected uppercase
deletion confirmation, accepted exactly `delete` and confirmed no guest records
remained in the export. The recovery key was masked in the recording; only new synthetic data
was used. The MP4 and chapter JSON are under `dist/submission/demo/`. This is
explicitly labelled staging browser evidence, not a ChatGPT/iOS recording or the
complete account/production reviewer walkthrough.

### Production

The intended hostname `https://aiireland.khimba.ai/health` still returns HTTP 403.
It remains attached to staging temporarily and is rejected by staging's origin
check. Production ingress is disabled. Production has only `SESSION_SECRET`;
Auth0 domain/client ID and Auth0 client secret remain unset. The confirmed
name/contact are configured locally for production, without opening ingress
or claiming that those updated values have been deployed to the closed Worker.
See [production prerequisites](../production.md) before transferring the hostname.

No OpenAI upload, domain verification, policy attestation or publication occurred.
Earlier browser administration was blocked while the Mac was locked. The owner
has now unlocked it and the Cloudflare support-address setup completed; OpenAI
and Auth0 administration remain separate pending tasks. No new account
permission, credential or legal claim was invented to bypass that handoff.

## Artifacts and regeneration

```sh
pnpm package:plugin --origin https://aiireland.khimba.ai --publisher "Steven Kearney" --email support@khimba.ai --draft
pnpm check:submission --network --output dist/submission/production-preflight.json
```

The draft is `dist/ai-ireland-plugin-draft.zip`. It now contains the owner-confirmed
Steven Kearney and support@khimba.ai; OpenAI verification remains pending. Its
SHA-256 is
`96d06a25830219c25d314c0e071a73a617b81f0c7d2bc2c253a0301d49c9747b`.
The checksum changes on regeneration because ZIP timestamps change.

`dist/submission-readiness.json`, `dist/submission/production-preflight.json` and
`dist/submission/staging-preflight.json` retain the observed readiness results.
The draft ZIP is not ready to upload as the final package. The bare Agent Plugins
MCP schema currently conflicts with OpenAI's documented per-server mixed/CIMD
extension; portal validation remains required, as explained in
[conformance evidence](../openai-conformance.md).

## Remaining actions

1. Complete OpenAI individual identity verification for Steven Kearney; the
   support/privacy contact is support@khimba.ai.
2. Resolve Auth0 tenant capacity, then configure the isolated production Auth0
   application and narrowly scoped identity permissions, with confirmation at
   any new permission grant. Administrator access was restored on 21 October;
   the current Free team has reached its tenant limit. The owner is choosing
   between an upgrade, a capacity request or another authorized team. No plan
   purchase or production tenant creation has occurred. Create private reviewer
   and disposable test accounts once capacity is available.
3. Finalize publisher-specific pages, monitoring and the production domain route;
   verify real production login, linking, export, account erasure and isolation.
4. Complete real ChatGPT desktop/Codex and native iOS checks, including the known
   initial component-load behavior. Record and host the complete walkthrough.
5. Use a verified OpenAI publisher and eligible project; upload/validate the final
   package, complete domain/tool/skill checks and enter reviewer credentials in
   the secure portal. Make truthful policy attestations, submit, and publish only
   after approval.

The owner's identity, credentials and attestations require their participation.
The remaining technical checks depend on production/account access and must not
be inferred from this staging preparation.
