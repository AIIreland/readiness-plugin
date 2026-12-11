# Reviewer access worksheet

Complete these fields in OpenAI **Review information → Review details**, not in
the plugin ZIP. This worksheet intentionally contains no account credentials.

- Final production login URL: `https://aiireland.khimba.ai/account/login`
- Environment: promoted EU-2 Auth0 tenant, with a dedicated AI Ireland Production
  client and database connection. Other apps share the tenant; production
  website login/save/export/deletion and verification-email delivery are verified.
  Reviewer-account setup, verification-link/password-recovery checks and
  authenticated cross-owner isolation remain pending.
- Main reviewer identity: pending creation by the authorized tenant administrator.
- Password: enter only in the secure portal; never in Git, this worksheet or chat.
- Additional account: separate disposable deletion fixture.
- Unaffected-owner fixture: required to verify ownership isolation.
- Sample data: personal/company completed assessments; one export fixture with
  more than 100 owned records, all synthetic.
- Required scope checks: assessments:read/write, account:export and account:delete.
- Sign-in must work without reviewer-dependent MFA, email/SMS codes, magic links
  or a private-network dependency. Use the dedicated review access path; do not
  weaken ordinary production-user security or reuse a personal administrator.
- Verify access immediately before submission and retain it for later reviews.

Confirmed publisher: **Steven Kearney**, publishing as an individual. Support
and privacy contact: **support@khimba.ai**. These were supplied by the owner;
OpenAI individual identity verification is still pending. Final availability
settings and policy attestations also remain pending. No company or business
verification is claimed.
