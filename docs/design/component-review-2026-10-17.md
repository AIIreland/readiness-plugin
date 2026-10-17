# ChatGPT component review — 17 October 2026

The original findings below are retained as the review record. The [implementation and second review](#implementation-and-second-review) records the completed changes.

## Verdict and scope

The core visual direction is coherent: restrained green accents, consistent illustrations, readable body text, generous answer targets and quiet outlines. The experience needs another interaction pass before being called polished. The largest problems are navigation, focus, long inline results and settings that do not affect the default experience.

This is an assistant review of current source, fresh renders of the staging widget in a simulated MCP Apps host, and the repository quality gate. It is not an independent human design certification or a new native ChatGPT iOS test. Synthetic assessments were used; no real account data was saved, exported or deleted. No runtime code was changed or deployed for this review.

Fresh mobile renders covered welcome, both confidence steps, all six questions on both tracks, task handoff, summary/full results, saved results, populated/empty history, receipts and privacy in light/dark themes. The quality gate also covered desktop, personalisation, narrow widths, keyboard access, reduced motion, CSS zoom and simulated embedded behavior. Native forms/settings were inspected in source; their actual host appearance remains unverified.

## Findings, in priority order

### 1. Plan expansion loses focus and puts the return control far below the decision — medium

`apps/ui/src/assessment.tsx:278`, `apps/ui/src/assessment.tsx:453`, `apps/ui/src/account.tsx:151`.

Expanding replaces the focused button with a different component. A fresh browser probe found `document.activeElement` became `BODY` in both themes. At a 390px width the sample full result was 2,171px tall; the collapse control was approximately 1,756px below the widget's top. Users must travel through the whole plan to find a small diagonal-arrow icon whose meaning is not obvious on touch devices.

Keep a stable, labelled “Show less” control near the result heading, use `aria-expanded`/`aria-controls`, and deliberately retain or move focus. Reveal one useful action at a time using shallow disclosures. Preserve inline-only behavior: do not reintroduce fullscreen to address this.

### 2. Privacy does not return to the screen that opened it — medium

`apps/ui/src/assessment.tsx:289`, `apps/ui/src/assessment.tsx:373`.

Opening privacy overwrites `accountView`. “Back to assessment” clears it instead of restoring history or the saved record. In the probe, opening privacy from a saved result returned to the earlier unsaved result; without an existing draft it returns to welcome. This is disorienting and makes users recover their saved record through another route.

Preserve the previous screen and restore it on Back. Use a simple back control at the top as well as any bottom action. This does not require deeper navigation or a modal.

### 3. Settings promise preferences the illustrated flow ignores — medium

`packages/adapters/src/mcp.ts:169`, `packages/adapters/src/native-forms.ts:222`, `apps/ui/src/assessment.tsx:128`.

The settings group exposes preferred track and inclusion of confidence questions. Those values are consumed by the native-form path. The default illustrated component does not read or receive them, always displays the track chooser and enters the opening confidence step. A user can change a preference successfully and see no effect in the normal experience.

Apply effective preferences to both presentations while retaining an obvious way to switch tracks, or explicitly label the settings as native-form-only until parity exists. Do not fetch account history or save answers as a side effect.

### 4. Stable sizing creates excessive blank space on short steps — medium

`apps/shared/design-tokens.css:43`, `apps/ui/src/style.css:501`.

The universal 560px content minimum keeps question positions stable but also applies to the shorter confidence and task screens. The fresh renders show a large empty area between their controls and navigation, followed by another divided privacy footer. This makes a short interaction feel longer and pushes Back out of reach.

Retain a common minimum for the six answer screens. Use a smaller content-driven minimum for optional steps, with no fixed maximum height or internal scrollbar. Preserve growth for text resizing and long answers.

### 5. The result name is visually clear but not sufficiently explained — medium

`apps/ui/src/assessment.tsx:413`.

The summary leads with a single stage such as “Building” and then the plan. Its meaning and the basis for the result are hidden under “Why this result?”. Removing repetitive helper text also removed the short interpretation that makes the outcome useful to a novice.

Add one concise, stage-specific sentence, for example: “You use AI for useful tasks. A few repeatable checks will help you build confidence.” Keep methodology, rubric identifiers and detailed evidence in the disclosure. Retain provisional and one-respondent qualifications when applicable.

### 6. Busy/error feedback is too far from the action and too generic — medium

`apps/ui/src/assessment.tsx:107`, `apps/ui/src/assessment.tsx:612`, `apps/ui/src/bridge.ts:139`.

Busy text appears at the bottom of the entire widget while errors appear above its content. On a long plan either can be outside the user's viewport. The shared error mentions connecting an account even for guest actions such as loading questions. The embedded component provides no local connect/recovery action; host authentication behavior therefore determines whether the user can recover smoothly.

Show progress on the initiating control, preserve its width, and give action-specific errors nearby. Distinguish retryable loading errors from save authentication needs. Provide a supported account-connection route when needed, preserving the draft. Do not claim that reloading the widget always repairs host failures.

### 7. Selection affordances do not advertise immediate advancement — medium

`apps/ui/src/question-step.tsx:43`, `apps/ui/src/confidence-step.tsx:37`.

Question rows use radio-like circles and confidence buttons look selectable, but tapping immediately advances. The selection animation generally disappears as that step unmounts. This is efficient once learned, but the visual convention suggests a separate confirmation step.

Use an action affordance such as a trailing chevron on unanswered rows, with a check for a previously recorded answer. For confidence, retain the endpoint labels and provide a concise one-time cue that choosing continues. Do not add nine repeated instructions or unnecessary Continue buttons.

### 8. Privacy and account screens lag behind the assessment's hierarchy — low

`apps/ui/src/privacy.tsx:28`, `apps/ui/src/account.tsx:22`.

Privacy is a long stack of download choices, FAQs, references, deletion and a bottom-only Back control. The always-visible browser download competes with the primary download even on capable hosts. Account deletion receipts use internal terms such as “provider cleanup” and “security marker” in their primary message.

Lead with clear account actions, place references under an optional disclosure, and expose the browser fallback when appropriate. Keep destructive actions explicitly labelled and typed confirmation intact. Use a short plain-language receipt with accurate retention and pending-cleanup details available below it; do not hide material consequences.

### 9. The embedded logo repeats host branding — low; prior user preference

`apps/ui/src/assessment.tsx:394`.

The requested official logo is inside the welcome widget as well as the surrounding ChatGPT app identity. Current OpenAI UI guidance advises leaving app branding to the host identity row. This is a conformance tension with the earlier explicit request to add the logo, not an authorization to remove it during this review.

For the strictest alignment, retain the logo on the standalone website/preview and use the host's icon/name for embedded rendering. Keep the assessment illustrations. Verify the actual configured host icon before removing any embedded branding.

## Screen inventory

| Screen/component                     | Assessment                                                                                                                                            |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Welcome / illustrated track choices  | Clear two-way choice; strong artwork and readable labels. Duplicated branding is the remaining guideline question.                                    |
| Confidence before and after          | Good targets and attached endpoint labels. Too much empty space; immediate advancement is not signalled.                                              |
| Six personal questions               | Consistent hierarchy and art. Keep hidden hints, clear answer anchors and Back. Improve the action affordance.                                        |
| Six company questions                | Same coherent system; longer options wrap without horizontal overflow in the reviewed renders.                                                        |
| Personalisation disclosure           | Useful control over confirmed context; keep it secondary and removable. No need to expose more profile detail.                                        |
| Task handoff to ChatGPT              | Composer handoff avoids a duplicate chat box; visually oversized for its content. Actual conversational handoff still needs native-host verification. |
| Result summary                       | Quiet and scannable. Needs one sentence interpreting the stage.                                                                                       |
| Complete plan                        | Useful content, excessive inline length and weak return control; focus loss reproduced.                                                               |
| History / empty history              | Clear labels, dates and appropriate next action. Privacy must return to the originating screen.                                                       |
| Saved assessment                     | Shares the plan design correctly. Same expansion/focus problem; privacy can lose the record view.                                                     |
| Save / delete receipts               | Straightforward confirmation structure. Account-erasure copy needs a plainer first sentence.                                                          |
| Privacy / export / account deletion  | Explicit consequences and typed confirmation are good. Improve hierarchy and top-level navigation.                                                    |
| Errors / loading                     | Retain recovery and accessible status announcements; make feedback local to the initiating action.                                                    |
| Native forms / settings / onboarding | Host-rendered, so custom CSS cannot establish consistency. Preference parity and actual installed-host checks remain pending.                         |

## Validation and limits

`pnpm check:all` passed: 179 unit/integration tests and 52 desktop/mobile browser tests. Formatting, typed lint, TypeScript, architecture checks, per-file coverage gates and production builds passed. Overall coverage: 98.66% statements, 97.86% branches, 98.61% functions and 99.65% lines. These passes do not invalidate the focused usability findings above.

Fresh render/probe artifacts are in `/tmp/ai-ireland-components-review`; review scripts and logs are in `/tmp/ai-ireland-components-review.mjs`, `/tmp/ai-ireland-components-probes.mjs` and `/tmp/ai-ireland-component-review-check.log`. These are simulated-host browser captures of staging HTML, not screenshots taken in the native ChatGPT app. No current end-to-end native iOS pass is claimed. Previously observed host startup/tool-call failures remain separate reliability work.

Official source checked: [OpenAI UI guidelines](https://developers.openai.com/plugins/concepts/ui-guidelines). Relevant principles are restrained native styling, concise inline interactions, no nested scrolling, clear action hierarchy, accessible imagery and avoiding redundant host branding. The current lengthy multi-screen inline experience remains a design tradeoff; removing app-triggered fullscreen does not by itself establish full guideline compliance.

## Implementation and second review

All nine app changes from the review are implemented. This second pass inspected fresh light/dark mobile renders of the revised component and the complete desktop/mobile browser flow. It remains the implementing assistant’s review, not an independent human assessment or native iOS certification.

| Original finding                           | Implemented result and evidence                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plan length, return control and lost focus | Shared PlanPanel keeps the same labelled button near the heading, with aria-expanded/aria-controls. Keyboard browser tests verify focus survives both directions for saved/new plans. Native named action disclosures allow one open action at a time. Examples stay within that action; foundations are a separate optional disclosure. No display-mode request is sent. |
| Privacy return loses originating screen    | Transient return state restores saved records/history and preserves a current draft. Unit and browser checks verify the saved record and date return; a top Back icon provides immediate navigation.                                                                                                                                                                      |
| Preferences ignored in illustrated flow    | Optional scoped preference metadata is validated by the bridge. Both presentations use the confidence toggle; welcome highlights/orders the preferred track while keeping both choices. Tests verify skipped before/after steps, Back/restart/resume paths, no saved-history reads and no automatic save.                                                                 |
| Excess blank space                         | Only scored questions use the shared content minimum. Optional confidence/task steps size to their content. Geometry tests retain matching question frames and verify optional screens are shorter; narrow-width and magnification checks remain.                                                                                                                         |
| Stage has no immediate meaning             | New and saved results include a concise stage interpretation. Provisional and company-response qualifications remain visible; detailed scoring stays under its existing disclosure.                                                                                                                                                                                       |
| Distant/generic loading and errors         | Pending labels and action-specific feedback sit beside initiating controls, including saved-record rows. Both idle/pending labels reserve space. OAuth challenges receive explicit connection recovery; generic guest failures do not mention sign-in. A connection message preserves the draft and requires a separate Save.                                             |
| Selection resembles a deferred radio form  | Unanswered choices now have action chevrons; recorded answers have checks. The opening confidence step has one concise continuation cue; repeated instructions were not added to every question.                                                                                                                                                                          |
| Privacy/receipt hierarchy                  | Host capability controls the primary download action; browser fallback is disclosed on capable hosts and primary on unsupported hosts. Failure opens the fallback. References are optional. Typed deletion, ownership/scopes and consequences remain intact. Receipts lead with plain language and retain accurate retention/pending-cleanup details in a disclosure.     |
| Duplicate embedded branding                | Embedded welcome uses ChatGPT’s supplied app identity; standalone preview/site retain the official logo and illustrations. The current development app was inspected and has a generic host icon. Public listing artwork/configuration remains a publishing task, not an app-rendering fix.                                                                               |

### Second-pass correction

The first revised render exposed a native disclosure marker on a line of its own. It added visual noise and height to each plan card. A trailing outline chevron now shares the summary grid with the week and action title. This was corrected before the final quality gate and screenshots below. The foundations list was also folded into one shallow disclosure.

In the 390px synthetic result probe, the expanded result reduced from about 2,171px to 1,640px. The return control moved from roughly 1,756px to 207px below the widget’s top. Focus after expansion is now BUTTON rather than BODY in both themes. These are fixture-specific measurements, not guaranteed heights for longer personalised text; content can still grow without clipping or nested scrolling.

### Visual evidence

- [All reviewed mobile states, light](screenshots/component-review/light-all.jpg)
- [All reviewed mobile states, dark](screenshots/component-review/dark-all.jpg)
- [Complete plan](screenshots/component-review/light-result-full.png)
- [Result summary, dark](screenshots/component-review/dark-result-summary.png)
- [Question actions](screenshots/component-review/light-question-3.png)
- [Opening confidence](screenshots/component-review/light-confidence-before.png)
- [Privacy controls on a host without downloads](screenshots/component-review/light-privacy-component.png)

The result is calmer and easier to navigate, with the original illustration system intact. No further concrete blocking app-design defect was found in this second pass. Actual ChatGPT iOS behavior, screen-reader use by a person, initial host loading reliability, authenticated file delivery and the host’s generic development icon remain outside what these screenshots establish. The existing host startup/tool-call investigation remains open; these UI changes are not claimed as its remedy.

The final `pnpm check:all` passed 187 unit/integration tests and 58 browser tests, including the added preference, privacy-return and focus regressions. Every existing per-file coverage floor is intact: aggregate coverage is 99.66% lines, 97.52% branches, 98.66% functions and 98.63% statements. A final feedback-placement check also moved the personalisation update status/error beside its own control.

The existing Optifly ChatGPT connection was refreshed and its settings page reloaded. It displays the updated preference descriptions for the illustrated/default assessment as well as native forms. [Actual ChatGPT settings evidence](screenshots/component-review/chatgpt-preferences.png) records this limited live check. No preference value, account grant, assessment record or host security setting was changed. It does not establish native iOS completion or account-data download/erasure.

## Native iOS whitespace follow-up

The user's subsequent iPhone screenshot showed that the earlier review had left too much space under the answers. Help, navigation and a text Privacy footer occupied separate rows with repeated dividers. That real-device evidence supersedes the earlier assessment of the footer's compactness.

A shared AssessmentToolbar now combines Back, assessment switching, Help, Skip and Privacy in one row of labelled outline ghost icons. Result Edit/Home reuse the same row with Privacy. Every icon retains an accessible name, title, keyboard action and 44px target; the controls wrap when text magnification reduces available width. “I’m not sure” stays an explicit quiet text action because uncertainty is different from asking for help or skipping. Help opens inline beneath the toolbar and closes when the question changes.

The separate Privacy footer and Help row are removed, the embedded step no longer inherits 32px outer section margins, and the scored-question content minimum is reduced from 560px to 500px. The ordinary six-question frame still remains stable across both tracks, while long content grows naturally. In the 390px synthetic preview, the question card is 652px high, around 25% shorter than the earlier render. No full-screen request or popup behavior was added.

- [Compact personal question, light](screenshots/compact-toolbar/light-question-1.png)
- [Compact personal question, dark](screenshots/compact-toolbar/dark-question-3.png)
- [Confidence screen](screenshots/compact-toolbar/light-confidence-before.png)
- [Optional task](screenshots/compact-toolbar/light-task.png)
- [Result utility row](screenshots/compact-toolbar/light-result-summary.png)

These are fresh simulated-host captures, not a new iPhone recording. The new regression verifies one 44px toolbar row at ordinary widths, a bounded gap below answers, icon-only Skip/Privacy controls, accessible labels and inline hint behavior without changing answers. Existing 320px/200% zoom, theme, stable geometry and privacy-return tests remain. Protocols, scopes, persistence and scoring are unchanged.

The compact-toolbar release passed `pnpm check:all`: 188 unit/integration tests and 58 browser tests, with every existing coverage gate met. Post-deployment checks matched the live preview/MCP resource to the tested bundle. [Live staging HTML in the light simulated host](screenshots/compact-toolbar/live-question-light.png) and [dark simulated host](screenshots/compact-toolbar/live-question-dark.png) confirm the rendered change. The ChatGPT connection refresh completed; actual adoption on iOS requires a fresh assessment.
