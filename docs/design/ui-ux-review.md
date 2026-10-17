# Independent AI UI/UX review

## Official welcome logo — 17 October 2026

The implementing assistant added the official AI Ireland logo beside the time estimate on the welcome screen. It keeps the original colours and proportions, uses a restrained 64px width and reserves its layout space. The complete image is embedded in the widget, so displaying it requires no extra network request. This is an implementation review, not a separate designer review. Browser checks cover decoding inside the restrictive embedded CSP, both themes, narrow screens and magnification.

[Mobile light](screenshots/branding/welcome-mobile-light.png), [mobile dark](screenshots/branding/welcome-mobile-dark.png), [desktop light](screenshots/branding/welcome-desktop-light.png) and [desktop dark](screenshots/branding/welcome-desktop-dark.png) show the reviewed placement.

Reviewed on 2026-10-16 by a separate AI reviewer against the actual browser screenshots, UI source, original artwork and current [OpenAI UI guidance](https://developers.openai.com/plugins/concepts/ui-guidelines). This is an AI design review, not a human expert certification, usability study, screen-reader test or actual ChatGPT/iOS host test.

## Original verdict (superseded in part by the iOS follow-up below)

The reviewer judged the interface polished, cohesive and approachable. Both illustrations share materials, lighting and emerald/ivory colours with a restrained warm accent. They remain clear in light and dark themes. The reviewer recommended keeping the artwork. After the revisions below, no further concrete UI/UX issue remained from the review.

## Findings and resolutions

| Finding                                                                                | Resolution and evidence                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P2: mistaken track selection had no immediate route back                               | Change assessment is available throughout the questionnaire; per-track answers and unfinished optional task text remain in transient UI memory. Unit and browser tests exercise switching tracks.                                                                        |
| P2: the multi-step questionnaire stayed inline                                         | Unfinished assessments request fullscreen where supported; unsupported/rejected requests cannot block progress. The simulated host tests verify the request.                                                                                                             |
| P2: automatic fullscreen could leave compact result details and the wrong action label | Accepted display requests, initial host state and later host context changes now update detail state. Unit tests exercise fullscreen/inline transitions, accepted toggles and a rejected-request fallback. The reviewer rechecked and closed this finding in the source. |
| P3: conformance evidence still described an outline illustration                       | The evidence now describes the original raster artwork, inline delivery, decorative image semantics and remaining host checks.                                                                                                                                           |
| Accessibility test: title-only ARIA label omitted visible caption text                 | Buttons now use native accessible names containing all visible text. Axe, image activation and decoding checks pass.                                                                                                                                                     |

The reviewer inspected all six screenshots below. At 320px the cards stack cleanly. At 200% CSS zoom, labels and descriptions remain readable without visible clipping. Small arrows are decorative parts of the large native button, rather than separate small touch targets. Hover movement is limited to pointing devices without a reduced-motion preference.

## Evidence

- [Mobile, light](screenshots/welcome-mobile-light.png)
- [Mobile, dark](screenshots/welcome-mobile-dark.png)
- [Desktop, light](screenshots/welcome-desktop-light.png)
- [Desktop, dark](screenshots/welcome-desktop-dark.png)
- [320px viewport](screenshots/welcome-320.png)
- [200% CSS magnification](screenshots/welcome-200-percent.png)
- [Artwork, saved assets and exact generation prompts](artwork.md)

The company illustration is a growth/team metaphor; its explicit label supplies the company meaning. Website account links consume mobile header space, but are absent from the embedded interface. These are considered design tradeoffs, not unresolved defects. Actual ChatGPT/iOS rendering, host image policy, fullscreen behavior, human comprehension and assistive-technology outcomes remain separate checks.

## Complete questionnaire follow-up

The follow-up review covered all six illustrated question topics, before/after confidence controls, optional task entry and results for personal/company tracks. The reviewer inspected all personal dark question screens, confidence and task screens in both themes, mobile dark and desktop light results, and representative long company questions. Automated browser evidence covers every state in both tracks and themes on desktop/mobile, plus 320px and 200% CSS magnification.

The reviewer found the complete flow cohesive, attractive, contemporary and approachable for beginners. Topic artworks share the welcome illustrations' materials and palette, while headings, progress, answer cards, confidence tiles and results form one visual system. Results are long but scannable. Two concrete refinements were made and independently rechecked:

| Finding                                                                         | Resolution                                                                                                                    |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| P2: detached endpoint captions could misrepresent confidence when controls wrap | Each caption now belongs to its corresponding confidence cell; each button's accessible name explains its rating and meaning. |
| P3: numbered answer badges felt like grades and cramped company answers         | Answer cards now show the full answer text and selection indicator without numbered badges.                                   |

Both findings are closed. The reviewer reported no further concrete issue from this scoped AI review. This does not establish human usability or actual ChatGPT/iOS host validation.

### Complete-flow screenshots

Each desktop/mobile folder contains 40 screenshots: before-confidence, all six questions, after-confidence, task and result for personal/company in light/dark themes.

- [Mobile confidence, dark](screenshots/full-flow/mobile/personal-dark-confidence-before.png)
- [Mobile question, dark](screenshots/full-flow/mobile/personal-dark-question-4.png)
- [Mobile optional task, light](screenshots/full-flow/mobile/personal-light-task.png)
- [Mobile results, dark](screenshots/full-flow/mobile/personal-dark-result.png)
- [Company question, light](screenshots/full-flow/mobile/company-light-question-6.png)
- [Desktop results, light](screenshots/full-flow/desktop/personal-light-result.png)

## iOS screenshot review — 17 October 2026

This follow-up is the implementing assistant’s review of the user's two 12:34 iPhone screenshots, source and browser checks; it is not an independent human usability study. The screenshots now establish that the illustrated welcome and confidence screen render in the native iOS app. They do not establish first-load reliability or completion of the whole flow.

**Verdict:** The emerald/ivory illustrations are coherent and welcoming. The experience was not yet intuitive: switching to fullscreen without a clear expand action introduced a host conversation sheet over the assessment. The earlier recommendation to automatically expand the questionnaire is superseded by this real-device evidence.

| Finding                                                                                                                           | Revision                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High: choosing a track or resuming answers automatically requested fullscreen; the iOS screenshot shows an overlapping host sheet | Removed both automatic requests. Questions stay in the current host surface. Complete-plan expansion remains an explicit action. The app cannot suppress the host's own chat sheet when fullscreen is chosen.               |
| Medium: nested question cards reduce usable mobile width                                                                          | Embedded question screens use a flat interior inside the host card. Standalone preview cards retain their frame.                                                                                                            |
| Medium: two narrow welcome columns wrap the company title and make the start screen tall                                          | Mobile image buttons become compact horizontal rows, keeping illustrations, descriptions and the whole-card touch target. Desktop retains two columns.                                                                      |
| Medium: confidence faces can look like a selection requiring an absent Continue button                                            | Instructions explicitly say “Tap a number to continue,” mark the opening step optional and explain that confidence does not affect readiness. Rating actions still advance immediately; returning shows the recorded value. |
| Low: ChatGPT adds a long welcome explanation after the card                                                                       | Existing tool/resource instructions discourage duplication. Host narration remains model controlled and cannot be guaranteed by component CSS.                                                                              |

Validation targets: no display requests on start/resume, retained answers after track changes, deliberate plan expansion, decoded images, accessibility, narrow widths, both themes and reduced motion. A fresh native iOS check is still required for the changed panel behavior. The screenshots supply evidence for the old behavior, not the patched build.

The final `pnpm check:all` passed 141 unit/integration tests and 44 desktop/mobile browser tests, including accessibility and 200% CSS zoom. All per-file coverage floors remain intact (99.59% lines, 97.55% branches, 98.51% statements, 98.75% functions overall). A mobile simulated-host interaction also verified that track selection and the confidence answer produce no display request. The [revised inline mobile welcome](screenshots/welcome-inline-mobile.png) was visually inspected. This is Chromium browser evidence, not a new native iOS test.

## Screen-by-screen refinement — 17 October 2026

This is the implementing assistant's design review of the rendered app, not an independent human review or an award certification. The aim is a quieter hierarchy: one question, one decision, and guidance only where it helps. The shared emerald/ivory artwork and host theme support remain the visual anchors.

| Screen                     | Finding and revision                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Welcome                    | The introduction, card descriptions and guest explanation repeated the same promise. Cards now pair artwork with a single label; one short introduction and a guest reassurance explain the experience.                                                                                                                                                                                                                  |
| Confidence before / after  | Several labels and a scoring disclaimer competed with the question. The progress row marks the step optional, the heading asks the question, and the short instruction explains immediate advancement. Meaningful endpoint captions remain attached to their controls.                                                                                                                                                   |
| All six personal questions | Topic eyebrows repeated the heading and always-visible help delayed the answers. Questions now lead with a heading and consistent answer cards. Help, examples and clarification remain available under “Need a hint?”.                                                                                                                                                                                                  |
| All six company questions  | The same hierarchy applies without repeating the one-respondent disclaimer on every step. The company result retains that qualification. Long questions and answers wrap naturally.                                                                                                                                                                                                                                      |
| Personalised questions     | The context disclosure no longer has a second surrounding card. Users can still inspect every confirmed field and return to general questions. The optional hint retains tailored examples.                                                                                                                                                                                                                              |
| Optional task              | Multiple instructions and a long privacy list were reduced to one relevant instruction and a concise, visible reminder to use public examples and omit sensitive information. The action plan remains available without a task.                                                                                                                                                                                          |
| Result summary             | Saving previously looked like the main outcome. “View complete plan” is now the primary action; saving is secondary and explicitly optional. Rubric details no longer compete with the readiness result.                                                                                                                                                                                                                 |
| Complete plan              | Week numbers appeared twice. Each action now has one week/time label, the task and a completion criterion; examples expand on request. Foundations and practice use simple section divisions rather than extra surrounding cards. Method details and restarting remain inside the result explanation disclosure. The optional usefulness survey was removed from the plan so completion does not introduce another task. |
| History / empty history    | Repeated account headings and general persistence copy were removed. The empty state explains how to save; populated history presents the actual records.                                                                                                                                                                                                                                                                |
| Saved plan / saved answers | Saved answers are readable evidence, task, confidence and professional context instead of raw JSON. Rubric information stays within the details disclosure. Returning to saved assessments has priority over starting another assessment.                                                                                                                                                                                |
| Saved / deleted receipts   | A single heading and scoped confirmation remain. Saved-assessment actions return to history first; account deletion offers a fresh assessment. Consequences of account deletion remain explicit.                                                                                                                                                                                                                         |
| Linked account pages       | Secondary legal/support navigation moved to a footer, leaving a quieter header. Saved details use the same readable structure and optional examples as the app. Destructive actions retain explicit consent and consequences.                                                                                                                                                                                            |
| Privacy / terms / support  | The shared shell, readable body text and quiet footer were reviewed. Policy information and the missing support-contact launch requirement remain visible because they affect trust and launch readiness.                                                                                                                                                                                                                |
| Error / busy states        | Recoverable error and status messages remain: they explain failed actions and prevent uncertainty. They are not treated as decorative helper text.                                                                                                                                                                                                                                                                       |

The standard step region is reduced from 600px to a shared 560px minimum after removing visible question help; answer targets use a shared 72px minimum. Heading and navigation positions remain consistent for standard content. These minima allow longer content, expanded hints and large text to grow. Confidence/task screens intentionally retain breathing room to avoid resizing the host between steps.

Validation includes the full quality gate, both tracks in light/dark desktop/mobile browser tests, narrow widths, 200% CSS magnification, keyboard focus, optional hints and embedded scrolling. The implementing assistant inspected rendered mobile contact sheets for every personal step, results, histories, saved records and receipts, plus complete company-flow and desktop screenshots. This does not establish native ChatGPT iOS behavior, human comprehension or screen-reader usability. Host-native forms and identity-provider screens have host-owned presentation.

### Revised screen evidence

- [Personal questions, confidence and optional task — light](screenshots/refinement/questions-light.jpg), [dark](screenshots/refinement/questions-dark.jpg)
- [All six company questions — mobile](screenshots/refinement/company-questions-light.jpg)
- [Welcome, histories, saved plan, receipts and linked pages — light](screenshots/refinement/account-light.jpg), [dark](screenshots/refinement/account-dark.jpg)
- [Welcome](screenshots/refinement/welcome-light.png)
- [Result summary — light](screenshots/refinement/result-summary-light.png), [dark](screenshots/refinement/result-summary-dark.png)
- [Complete plan — light](screenshots/refinement/result-full-light.png), [dark](screenshots/refinement/result-full-dark.png)

## Question flow and motion follow-up — 17 October 2026

Answering and confidence choices now update the local wizard immediately. They no longer display a network busy state while waiting for the optional host context update. The bridge sends one model-context update at a time and replaces pending intermediate snapshots with the latest full state. A delayed or rejected update cannot block answering, editing or finishing the assessment.

The stable question frame remains in place. Only the new content enters from 6px to the side over 180ms at full opacity; Back uses the opposite direction. Progress changes colour without shrinking or replaying its scale animation. Reduced-motion settings remove all transitions, including when changed mid-assessment. Text remains readable and controls remain available during the transition.

Tests exercise a complete wizard with context acknowledgements held until after the result appears, then verify the final explicit answers and result reach the host in order. Separate tests cover coalescing, rejected updates, retained answers, forward/back motion, stationary frame/navigation geometry, reduced motion and magnification. This is browser and simulated-host evidence; native ChatGPT iOS verification remains a separate check.

## Quieter text and ghost controls — 17 October 2026

Following the user's result-screen screenshot, the implementing assistant removed the redundant readiness-snapshot eyebrow and moved the generic methodology paragraph into “Why this result?”. Provisional status and the company respondent limitation stay visible. Compact plans now use three numbered rows instead of nested cards with repeated week/minute captions; complete plans retain scheduling, tasks, examples and completion criteria.

All assessment body and secondary text now use the shared 16px base size. The confidence instruction and optional-stage captions no longer compete with the question. Confidence endpoint labels remain useful and readable. Back, Home, Edit, collapse and Help use consistent outline icons with accessible names and titles. Buttons have at least 44px touch targets and keyboard focus; hints remain native disclosures. Saving, answer choices, account actions and privacy instructions retain explicit wording.

The implementing assistant inspected light/dark mobile summaries, question and confidence screens, the optional task, the complete plan, saved records and history. This is an implementation review, not an independent designer certification or native iOS check. The full quality gate passed 157 unit/integration and 48 browser tests with per-file coverage floors intact. Embedded tests verify keyboard activation of the ghost Edit control, minimum target size, return to track selection, and opening the result explanation. Existing tests cover both tracks, light/dark accessibility, 320px/200% reflow and stable step geometry.

- Result summary: [light](screenshots/quiet-ui/result-light.png), [dark](screenshots/quiet-ui/result-dark.png)
- Question and navigation: [light](screenshots/quiet-ui/question-light.png), [dark](screenshots/quiet-ui/question-dark.png)
- [Optional task](screenshots/quiet-ui/task-light.png)
- [Complete plan](screenshots/quiet-ui/complete-plan-dark.png)
