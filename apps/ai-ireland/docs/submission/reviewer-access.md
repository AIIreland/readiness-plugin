# Reviewer access worksheet

## AI Ireland production target

Use [the cutover guide](../ai-ireland-cutover.md) for https://mcp.aiireland.ie/mcp. Keep the existing service active until verification succeeds. The previous deployment evidence below applies only to Khimba.

Complete these fields in OpenAI **Review information → Review details**, not in
the plugin ZIP. This worksheet intentionally contains no account credentials.

- AI Ireland login target after Auth0 setup: `https://mcp.aiireland.ie/account/login`

## Previous reviewer evidence

- Environment: promoted EU-2 Auth0 tenant, with a dedicated AI Ireland Production
  client and database connection. Other apps share the tenant; production
  website login/save/export/deletion and verification-email delivery are verified.
  Reviewer-account setup and authenticated cross-owner isolation are verified.
  Verification-link/password-recovery checks remain pending.
- Main reviewer identity: created through Auth0 signup API on 22 October 2026;
  real website and portal OAuth sign-in succeeded. Credentials saved in the secure
  OpenAI form; its UI confirmed Progress saved.
- Password: enter only in the secure portal; never in Git, this worksheet or chat.
- Additional account: the disposable deletion fixture was deleted successfully
  after owner confirmation; provision a new fixture if another deletion run is needed.
- Unaffected-owner fixture: separate login and cross-owner denial verified.
- Retained reviewer sample data: one synthetic personal Building assessment.
  The separate synthetic company fixture was deleted during lifecycle verification.
  Larger export fixtures are test-plan cases, not asserted as seeded in this account.
- Required scope checks: assessments:read/write, account:export and account:delete.
- Sign-in must work without reviewer-dependent MFA, email/SMS codes, magic links
  or a private-network dependency. Use the dedicated review access path; do not
  weaken ordinary production-user security or reuse a personal administrator.
- Verify access immediately before submission and retain it for later reviews.

Confirmed publisher: **Steven Kearney**, publishing as an individual. Support
and privacy contact: **support@khimba.ai**. These were supplied by the owner;
OpenAI Platform confirmed the selectable verified individual identity on
22 October 2026. Final availability
settings and policy attestations also remain pending. No company or business
verification is claimed.

## Portal setup progress — 22 October 2026

The owner approved the portal's MCP OAuth scopes and subsequently requested
direct backend provisioning instead of manual signup.

The owner subsequently requested direct backend provisioning. Three test identities
were created in the dedicated production database connection; the disposable
identity has since been deleted with owner confirmation. No
management grant, password policy, MFA setting or email-verification state was
changed. The retained reviewer has one synthetic personal Building result; its
initially empty history and subsequent explicit save/read were verified live.
The reviewer JSON export was verified, the isolation identity was denied access
to the reviewer result, and the disposable identity completed permanent deletion.
Production D1 confirms its synthetic record is gone and the reviewer record remains.
Passwords remain outside the source/release archives and are not included in video
frames. Fresh native-host checks and the complete hosted walkthrough remain pending.
