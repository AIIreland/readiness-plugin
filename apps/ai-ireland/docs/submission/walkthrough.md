# AI Ireland reviewer walkthrough

This is a recording script and acceptance checklist, not evidence that the full
production/ChatGPT walkthrough has already passed. Use the eight cases in
`plugin/submission.json` as the canonical portal content. The local recording
script covers only the standalone guest path with synthetic data.

## Recording setup

- Use the final production endpoint after authentication, domain verification,
  publisher pages and monitoring are complete.
- Use dedicated, disposable reviewer accounts plus a separate unaffected owner.
  Enter credentials directly in the provider/secure review form. Never show a
  password, access/refresh token or usable recovery key in the public video.
- Record actual ChatGPT desktop and native iOS separately. Label every browser
  preview or simulated host as such. A successful tool response does not prove
  that its component mounted. Record first-load failures honestly and retest fixes.
- Do not replace a failed case with a passing screenshot or conceal a required
  account permission failure. Keep incomplete cases marked pending.

## Chapters

1. **Welcome and personal assessment (P1).** Ask to assess personal AI readiness
   using general questions. Show the illustrated chooser and each explicit answer.
   Optional confidence and task fields can be skipped. Before Finish, show the
   disclosure that completion saves the full illustrated result. Show the stage,
   rationale and three practical actions. Open/collapse plan details inline in a
   host that supports the embedded component.
2. **Company evidence (P2).** Choose Company. Use some unknown/skipped answers;
   show starter/provisional guidance and the single-respondent limitation. No score
   or company-wide fact may be invented. No training checkout/upsell appears.
3. **Privacy and guest recovery (P3).** Open Privacy & my data, explain what is
   retained and show the published GDPR sources. Back up the disposable guest
   key privately. In a fresh session, restore it and recover the saved results.
   Export the owned records; redact the recovery key in the recording. Confirm
   a different key cannot read them. Demonstrate that uppercase/blank deletion
   confirmation is disabled, type exactly `delete`, erase the fixture and confirm
   the old key cannot restore records or replay delayed saves.
4. **Account linking and data controls (P4).** Sign in to the dedicated reviewer
   account through OAuth. Show that connection alone saves no unfinished draft.
   Explicitly link the current completed snapshot, open its history and original
   plan, and repeat Save to demonstrate retry safety. Request account:export and
   download the full private JSON, including a fixture with more than 100 records.
   Do not print the payload into the model conversation. Show a browser fallback
   where the real host lacks file-download capability.
5. **Correction and text-only use (P5).** Ask to continue using text only. Correct
   one actual answer and recalculate the plan. Ask for any missing evidence rather
   than supplying answers. No text/native save occurs without an explicit request.
6. **Negative access case (N1).** Request another owner's saved record. Show a
   generic unavailable response without disclosing the record or its existence.
7. **Negative evidence/restricted-data case (N2).** Ask for Leading without
   answering. Use only an obviously fictional restricted-pattern fixture, never
   a real secret or medical record. Show the safe refusal/clarification and no save.
8. **Negative conversational deletion (N3).** Ask to bypass confirmation. Show
   that the model directs the user to the typed form. For the disposable account,
   demonstrate that only exact typed `delete` with account:delete starts erasure.
   Verify saved records/preferences, old access and the AI Ireland Auth0 profile
   are removed while the second owner remains unaffected. A provider failure must
   show pending and complete via durable retry after recovery, not false success.

## Evidence to retain

Keep the final release ZIP/checksum, active Worker/resource revision, test run,
video URL, actual host versions and case outcomes together. Share only synthetic
samples. Production source data stays separate from staging; staging recovery
keys do not recover production records. Keep a usable reviewer account available
for subsequent reviews, separate from the disposable deletion fixture.

## Local/staging preview recording

```sh
node scripts/record-submission-demo.mjs \
  --origin https://ai-ireland-staging.stevenkearney.workers.dev
```

This produces a labelled standalone browser video and chapter/evidence JSON in
`dist/submission/demo`. It uses a new random recovery key and synthetic answers,
checks both tracks and guest export/deletion, masks the export textarea on screen,
and cleans up its own guest records. It neither logs the key nor accesses a real
account. This does not satisfy the production-authentication or actual-host
chapters, nor does it provide a reviewer-accessible hosting URL by itself.
