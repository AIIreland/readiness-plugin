# Submission preparation status — 21 October 2026

**Draft preparation is complete locally. The plugin has not been submitted,
approved or published. Public production access is not ready.**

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

## Verified evidence

The final local `pnpm check:all` passed with 244 unit/integration tests across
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
only; no application code changed after that run.

### Staging

Worker version `047ac61d-8bbb-4071-91f1-cfefc925656c` was deployed successfully.
The [staging preview](https://ai-ireland-staging.stevenkearney.workers.dev/preview)
is available. Live read-only checks confirmed health, public policy pages,
OAuth discovery, all required tools, guest-retention facts and byte-equivalent
preview/resource HTML. Sixteen tools are advertised; only `render_assessment`
links the UI resource:

```text
ui://ai-ireland/assessment-0b516aa170d052e8bc36fff6627fe5672550499e1b5e5eccc9cd7f6e99aae13f.html
```

The preflight deliberately remains nonzero for staging because the legal
publisher, monitored support contact and complete review-video URL are missing.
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
Auth0 domain/client ID, Auth0 client secret and the support email remain unset.
See [production prerequisites](../production.md) before transferring the hostname.

No OpenAI upload, domain verification, policy attestation or publication occurred.
Browser administration was blocked because the Mac was locked and the OpenAI
settings tab could not be attached; an unlock was requested. No new account
permission, credential or legal claim was invented to bypass that handoff.

## Artifacts and regeneration

```sh
pnpm package:plugin --origin https://aiireland.khimba.ai --draft
pnpm check:submission --network --output dist/submission/production-preflight.json
```

The draft is `dist/ai-ireland-plugin-draft.zip`. It deliberately contains
`Publisher confirmation required` rather than an invented publisher. Its
SHA-256 is
`c372cfdbbf81a4a070682e2b48e3998ec9a6fd95be7e0a0aed6ba4fe03f50397`.
The checksum changes on regeneration because ZIP timestamps change.

`dist/submission-readiness.json`, `dist/submission/production-preflight.json` and
`dist/submission/staging-preflight.json` retain the observed readiness results.
The draft ZIP is not ready to upload as the final package. The bare Agent Plugins
MCP schema currently conflicts with OpenAI's documented per-server mixed/CIMD
extension; portal validation remains required, as explained in
[conformance evidence](../openai-conformance.md).

## Remaining actions

1. Confirm the exact legal publisher and a real monitored support/privacy email.
2. Restore browser administrator access. Configure the isolated production Auth0
   application and narrowly scoped identity permissions, with confirmation at
   any new permission grant. Create private reviewer and disposable test accounts.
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
