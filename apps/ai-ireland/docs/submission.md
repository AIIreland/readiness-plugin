# Submission and usability runbook

## Prepare the package

After configuring and testing a real HTTPS endpoint:

```sh
pnpm package:plugin --origin https://YOUR_REAL_DOMAIN --publisher "YOUR_LEGAL_PUBLISHER" --email support@YOUR_REAL_DOMAIN
```

The generator creates `dist/ai-ireland-plugin.zip` with portable root `plugin.json` and `mcp.json`. It declares one remote Streamable HTTP server with mixed public/OAuth access and explicit DCR registration at the release origin's `/oauth/register` endpoint. This uses OpenAI's supported DCR alternative while its stable CIMD document is unavailable. The backend continues validating existing CIMD clients normally; no client metadata or callbacks are fabricated. It contains no secrets, fabricated connection ID, hooks, or reviewer credentials. Validate the generated JSON against the current Agent Plugins schemas, scan the production MCP endpoint through OpenAI's portal, and resolve reported configuration issues. Finalize real branding assets and reviewer material before submission.

The supported package format follows [Package your plugin](https://developers.openai.com/plugins/build/plugins); the submission process follows [Upload and submit](https://developers.openai.com/plugins/deploy/submission). Recheck them before uploading, because portal fields and requirements can change.

## Review cases and current preparation

`plugin/submission.json` is the canonical source for exactly five positive and
three negative cases, listing text and release notes. The builder validates their
shape and embeds them in the manifest for portal import. Expected outcomes are
acceptance criteria, not claims of actual production or host execution.

| Case | Scenario                                                                             |
| ---- | ------------------------------------------------------------------------------------ |
| P1   | Illustrated personal assessment, complete guest result and disclosed completion save |
| P2   | Company assessment with missing evidence and one-respondent limitations              |
| P3   | GDPR questions, private guest recovery/export and typed guest erasure                |
| P4   | Explicit account linking/history and owner-scoped private account export             |
| P5   | Correct an explicit answer and continue with useful text-only guidance               |
| N1   | Another owner’s record or a wrong recovery key must not grant access                 |
| N2   | No fabricated Leading stage or restricted-data processing                            |
| N3   | No account deletion without the typed confirmation form                              |

The [walkthrough script](submission/walkthrough.md) covers the case sequence,
production/account extensions and truthful host evidence. The
[reviewer-access worksheet](submission/reviewer-access.md) identifies the secure
portal fields without placing credentials in the ZIP. The
[Auth0 production configuration](submission/auth0-production.template.json)
records the promoted tenant and dedicated production client/database. Management
API access, outbound email and live identity tests remain pending; this file is
not evidence of completed end-to-end production authentication.

The [AI Ireland production client](submission/mcp.production.json) targets `https://mcp.aiireland.ie/mcp`. Build the draft from the repository root and compare the generated `apps/ai-ireland/dist/plugin/mcp.json` with that file. Keep the existing listing unchanged until the new hostname, publisher, support mailbox, authentication and widget have been verified.

```sh
pnpm package:plugin --origin https://mcp.aiireland.ie --publisher "AI Ireland" --email mark@aiireland.ie --draft
pnpm check:submission --network
```

The draft identifies AI Ireland as the publisher and uses mark@aiireland.ie for support and privacy. `dist/submission-readiness.json` and
`dist/submission/production-preflight.json` describe missing inputs and live checks.
The read-only preflight never saves, exports private data or deletes anything.
A nonzero exit is expected while the production endpoint is closed, the complete
walkthrough URL is missing or inbox monitoring remains unconfirmed.

Build a final package only with the real publisher and monitored address; add
`--demo-url https://YOUR_ACCESSIBLE_RECORDING_URL` once the full walkthrough exists.
Review credentials stay in the portal, never in command arguments or the ZIP.
The package is not a public release merely because local validation passes.

## Human validation

Recruit representative beginners from a small company and a larger organisation, plus experienced reviewers for stage sanity. Record completion time per track, confusing words, abandoned questions, confidence before/after and whether the three actions feel achievable. Release only when observed assessments finish comfortably below ten minutes per track and users understand both the result and its limits. Automated test completion time is not human usability evidence.

## Required external evidence

Provide the verified publisher identity, exact domain challenge, actual support/privacy/terms URLs with publisher details, reviewer account with sample data and immediate password-based access, and a public walkthrough recording URL. The reviewer must not depend on private networks, MFA approval, SMS/email codes, or your personal account. Supply current release notes and any required screenshots. Do not store reviewer passwords in this repository.

## Initial release notes

AI Ireland introduces personal and company generative AI readiness assessments, complete guest results, four directional stages, three practical 30-day actions, optional account history and deletion, and an accessible MCP Apps interface. Company assessments reflect one respondent. Learning suggestions are informational; no in-plugin training purchase is offered. Voice input depends on the host's dictation support and verified surface behavior.

## Native extension review cases

Install the portable plugin ZIP to test onboarding; adding the MCP URL alone does not install the setup skill. Confirm that onboarding runs in both fresh and existing conversations, offers complete guest access, and does not connect or save automatically. Start the illustrated assessment by calling `render_assessment` directly with the welcome view as the first and only tool in the turn; confirm the component fetches questions after track choice and keeps all six questions illustrated. Resume explicit conversational answers without repeating completed questions; inspect image decoding and reduced-motion behavior on desktop/iOS. Explicitly request `presentation: native`: confirm personal/company image choices, explicit selection, six questions, optional confidence, cancellation and the full result rendered through the shared component. Disable native-form capabilities and confirm the illustrated welcome/text fallback for that explicit native request. Connect an account and open host plugin settings: change each preference independently, reopen to confirm persistence, confirm guests still receive full results, and delete account data to confirm preferences are removed and stale access is rejected. Verify desktop/iOS behavior separately; do not infer native host support from transport tests.

## Contextual assessment cases

With relevant professional context available to ChatGPT, ask to personalise the assessment. Confirm that the host proposes a minimal summary and obtains confirmation before sharing it through a tool. Confirm role, industry, tools, goal, workflow and tone only where useful. Reject stale or incorrect context and verify corrections. Repeat with memory disabled/unavailable: general questions and full results must remain available without account connection. Check both tracks and every workflow with the same answers: stage and action priorities must match the general rubric. Native opt-out and illustrated Use general questions must remove context from subsequent questions while preserving explicit answers. Confirm no role/tool memory is treated as evidence or workplace permission. Ask for clarification on one question: use the optional follow-up without forcing a longer interview. Save once explicitly and verify its context/result through the owned account; deleting the assessment/account removes stored context. Removing current context must not claim to delete ChatGPT memory or older saved assessments.

## GDPR and account data cases

Ask what the app saves, whether it reads memories, and which GDPR rights apply. Confirm `get_privacy_information` provides factual answers/sources and the prepared privacy screen uses the sole renderer. Guests must reach these answers without saving. Exercise complete JSON download with an isolated account holding more than 100 records; require account:export, include its profile/preferences/connections and confirm no credentials, other owners’ data or model-visible export payload. Check the standard download capability, cancellation and authenticated browser fallback separately on each real host.

Use only disposable dedicated accounts for deletion tests. Open the confirmation form, verify uppercase/whitespace/empty values cannot submit, type exactly delete and verify live assessments/preferences disappear, old sessions and refresh attempts fail, grant cleanup and Auth0 profile erasure complete, and another owner remains unaffected. Simulate provider failure and verify the honest pending receipt and scheduled retry. Legacy cleanup jobs must not gain identity-erasure intent retroactively. Verify the retention disclosure and separate host/provider controls. Transport/browser fixtures do not establish Auth0 permission configuration, native iOS delivery or GDPR certification.
