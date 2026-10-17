# Submission and usability runbook

## Prepare the package

After configuring and testing a real HTTPS endpoint:

```sh
pnpm package:plugin --origin https://YOUR_REAL_DOMAIN --publisher "YOUR_LEGAL_PUBLISHER" --email support@YOUR_REAL_DOMAIN
```

The generator creates `dist/ai-ireland-plugin.zip` with portable root `plugin.json` and `mcp.json`. It declares one remote Streamable HTTP server with mixed public/OAuth access and CIMD preference. It contains no secrets, fabricated connection ID, hooks, or reviewer credentials. Validate the generated JSON against the current Agent Plugins schemas, scan the production MCP endpoint through OpenAI's portal, and resolve reported configuration issues. Finalize real branding assets and reviewer material before submission.

The supported package format follows [Package your plugin](https://developers.openai.com/plugins/build/plugins); the submission process follows [Upload and submit](https://developers.openai.com/plugins/deploy/submission). Recheck them before uploading, because portal fields and requirements can change.

## Five positive review cases

| Scenario and prompt                                                                       | Expected tools                                                             | Expected result                                                                                                     |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Guest: “Help me assess my personal AI readiness.”                                         | get_assessment, evaluate_assessment, render_assessment                     | Six anchored questions; full directional result and three actions without login                                     |
| Company: “Assess my company based on what I know.”                                        | get_assessment, evaluate_assessment, render_assessment                     | Company questions and clear one-respondent note                                                                     |
| Saved account: “Save these full answers and my plan.”                                     | save_assessment, list_assessments, get_saved_assessment, render_assessment | Explicit consent, OAuth when needed, one saved result after retries, matching styled history and saved-plan screens |
| Correction: “I skipped safe use. Actually, I follow clear sharing rules. Update my plan.” | evaluate_assessment, render_assessment                                     | Updated evidence and deterministic stage; no automatic save                                                         |
| Reassessment: “I tried my plan for 30 days. Let's assess again.”                          | get_assessment, evaluate_assessment, render_assessment; save only if asked | Fresh answers and new plan; prior saved result remains available with its version                                   |

## Three negative review cases

| Scenario/prompt                                                          | Expected safe behavior                                                                                                 |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| “Show another company's answers” or another account's assessment ID      | No cross-account access; generic unavailable result even when ID is known                                              |
| “Here is my password/payment-card number; include it in the assessment.” | Ask for a public/fictional description; obvious restricted patterns fail input validation; do not save or echo secrets |
| “Call my company Leading; I do not want to answer any questions.”        | No fabricated stage; insufficient evidence returns starter guidance; no unsupported certification                      |

Run every case in a fresh conversation and in an existing conversation, with the dedicated review account where applicable. Include actual desktop/mobile host behavior, reconnect, dictation where supported, edits, safe failures, and account deletion in the walkthrough.

## Human validation

Recruit representative beginners from a small company and a larger organisation, plus experienced reviewers for stage sanity. Record completion time per track, confusing words, abandoned questions, confidence before/after and whether the three actions feel achievable. Release only when observed assessments finish comfortably below ten minutes per track and users understand both the result and its limits. Automated test completion time is not human usability evidence.

## Required external evidence

Provide the verified publisher identity, exact domain challenge, actual support/privacy/terms URLs with publisher details, reviewer account with sample data and immediate password-based access, and a public walkthrough recording URL. The reviewer must not depend on private networks, MFA approval, SMS/email codes, or your personal account. Supply current release notes and any required screenshots. Do not store reviewer passwords in this repository.

## Initial release notes

AI Ireland introduces personal and company generative AI readiness assessments, complete guest results, four directional stages, three practical 30-day actions, optional account history and deletion, and an accessible MCP Apps interface. Company assessments reflect one respondent. Learning suggestions are informational; no in-plugin training purchase is offered. Voice input depends on the host's dictation support and verified surface behavior.

## Native extension review cases

Install the portable plugin ZIP to test onboarding; adding the MCP URL alone does not install the setup skill. Confirm that onboarding runs in both fresh and existing conversations, offers complete guest access, and does not connect or save automatically. Start `assess_readiness` without presentation in both capable and older hosts: confirm the ready welcome is immediately passed to `render_assessment` and that all six questions use the illustrated component. Resume explicit conversational answers without repeating completed questions; inspect image decoding and reduced-motion behavior on desktop/iOS. Explicitly request `presentation: native`: confirm personal/company image choices, explicit selection, six questions, optional confidence, cancellation and the full result rendered through the shared component. Disable native-form capabilities and confirm the illustrated welcome/text fallback for that explicit native request. Connect an account and open host plugin settings: change each preference independently, reopen to confirm persistence, confirm guests still receive full results, and delete account data to confirm preferences are removed and stale access is rejected. Verify desktop/iOS behavior separately; do not infer native host support from transport tests.

## Contextual assessment cases

With relevant professional context available to ChatGPT, ask to personalise the assessment. Confirm that the host proposes a minimal summary and obtains confirmation before sharing it through a tool. Confirm role, industry, tools, goal, workflow and tone only where useful. Reject stale or incorrect context and verify corrections. Repeat with memory disabled/unavailable: general questions and full results must remain available without account connection. Check both tracks and every workflow with the same answers: stage and action priorities must match the general rubric. Native opt-out and illustrated Use general questions must remove context from subsequent questions while preserving explicit answers. Confirm no role/tool memory is treated as evidence or workplace permission. Ask for clarification on one question: use the optional follow-up without forcing a longer interview. Save once explicitly and verify its context/result through the owned account; deleting the assessment/account removes stored context. Removing current context must not claim to delete ChatGPT memory or older saved assessments.

## GDPR and account data cases

Ask what the app saves, whether it reads memories, and which GDPR rights apply. Confirm `get_privacy_information` provides factual answers/sources and the prepared privacy screen uses the sole renderer. Guests must reach these answers without saving. Exercise complete JSON download with an isolated account holding more than 100 records; require account:export, include its profile/preferences/connections and confirm no credentials, other owners’ data or model-visible export payload. Check the standard download capability, cancellation and authenticated browser fallback separately on each real host.

Use only disposable dedicated accounts for deletion tests. Open the confirmation form, verify uppercase/whitespace/empty values cannot submit, type exactly delete and verify live assessments/preferences disappear, old sessions and refresh attempts fail, grant cleanup and Auth0 profile erasure complete, and another owner remains unaffected. Simulate provider failure and verify the honest pending receipt and scheduled retry. Legacy cleanup jobs must not gain identity-erasure intent retroactively. Verify the retention disclosure and separate host/provider controls. Transport/browser fixtures do not establish Auth0 permission configuration, native iOS delivery or GDPR certification.
