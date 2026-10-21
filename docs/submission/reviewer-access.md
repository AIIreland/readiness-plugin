# Reviewer access worksheet

Complete these fields in OpenAI **Review information → Review details**, not in
the plugin ZIP. This worksheet intentionally contains no account credentials.

- Final production login URL: `https://aiireland.khimba.ai/account/login`
- Environment: isolated AI Ireland production Auth0 tenant (not yet configured).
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

User decisions still needed: verified publisher/legal identity, monitored
support/privacy address, final availability settings and policy attestations.
Business verification and legal attestations must reflect the real publisher;
no value in this worksheet claims they are complete.
