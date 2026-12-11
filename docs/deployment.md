# Deployment and account setup

## Khimba application domains

Use one first-level subdomain of `khimba.ai` per Cloudflare app. AI Ireland uses
`aiireland.khimba.ai` (DNS hostnames are case-insensitive). Add each app as a
Cloudflare Worker Custom Domain, with its own routing, access controls and
identity-provider callback URLs.

On 19 October 2026, `khimba.ai` was added to Cloudflare's Free plan in account
`d015181a46d41c84d1826adfa15fb00b`, zone `e0f39ef35dd80baa44a0b1485eaa1bde`.
AWS remains the registrar. Its nameservers were changed successfully to
`albert.ns.cloudflare.com` and `roxy.ns.cloudflare.com` (AWS operation
`f706c799-255f-41f5-8573-388be109f61b`). Cloudflare reports the zone active as of production preparation.

All existing AWS service and certificate-validation targets were imported and
verified against Cloudflare's authoritative DNS. Route 53 alias A/AAAA pairs
became DNS-only CNAMEs to the same AWS targets; Cloudflare flattens the apex
CNAME, with both A and AAAA answers verified. All 16 imported names remain
DNS-only, preserving direct AWS routing. The original Route 53 hosted zone
`Z0767394TH25N9S1QCBZ` is retained as a recovery reference. No DNSSEC keys were
configured at the registrar.

The custom domain is temporarily attached to `ai-ireland-staging`; its origin
check rejects requests on that hostname. The new isolated production Worker will
receive it after the [production prerequisites](production.md) pass. Staging keeps
its workers.dev origin and separate data. Other existing Cloudflare apps have not
been migrated.

## Local and staging

Start with README.md. Anonymous assessments work without credentials. Copy `.env.example` to `.dev.vars` only when configuring real authentication; never commit it. Local HTTP previews cannot establish the Secure cookies required for the full identity flow reliably; use a staging HTTPS origin for end-to-end Auth0 testing.

Create an Auth0 Regular Web Application. Enable Authorization Code, RS256 ID tokens, and an appropriate database/password or managed login connection. Set its exact Allowed Callback URL to `https://YOUR_PUBLIC_ORIGIN/auth/callback`. AI Ireland's OAuth provider handles the ChatGPT/Codex callback separately through validated CIMD/DCR metadata; do not put a host callback into the Auth0 upstream application. The same upstream Auth0 subject ties website and MCP account data together.

Configure `AUTH0_DOMAIN` as a hostname (no scheme or path), `AUTH0_CLIENT_ID`, public origin, dedicated widget origin and support email. Set `AUTH0_CLIENT_SECRET` and a random 32+ character `SESSION_SECRET` as Worker secrets. The latter signs short-lived website PKCE/state cookies. Browser sessions last at most one hour; sign in again after expiry. No upstream access or refresh token is stored.

## Cloudflare resources

1. Create a D1 database with EU jurisdiction at creation: `pnpm exec wrangler d1 create ai-ireland --jurisdiction eu`. Replace the local placeholder database ID in a separate production Wrangler configuration.
2. Create the OAuth KV namespace and set its real ID. KV holds authorization information, never assessment answers. Global KV and Worker processing must be described accurately in privacy information.
3. Configure custom HTTPS domains. `PUBLIC_ORIGIN` must exactly match the request origin, without a trailing slash. `UI_ORIGIN` must be a real dedicated origin unique to this plugin. Verify host behavior with this metadata in staging.
4. Optionally bind an Analytics Engine dataset as `METRICS`. Without the binding, categorical event requests succeed without writing analytics. With it, events contain only event/track/dimension/duration categories, bounded confidence delta and usefulness. No user/session identifiers or answer content are accepted. Configure dataset retention/access and disclose enabled analytics before launch.
5. Apply migrations to staging, then production: `pnpm exec wrangler d1 migrations apply ai-ireland --remote --config PATH_TO_PRODUCTION_CONFIG`.
6. Include the `ACCOUNT_CLEANUP` Durable Object binding and `v1-account-cleanup` class migration from the checked-in configuration. All interactive and scheduled cleanup must use that coordinator. Wrangler applies the class migration when deploying; no new D1 schema migration is needed for the coordinator.
7. Build, validate and deploy using the separate configuration: `pnpm check:all`, then `pnpm exec wrangler deploy --config PATH_TO_PRODUCTION_CONFIG`. Configure secrets in the same environment/configuration.

No remote resources are created and nothing is deployed by the checked-in build or test scripts. Do not deploy the local placeholder configuration. Set a verified publisher identity, actual business contact and applicable terms/privacy information before public access; the bundled copy describes application behavior and still needs publisher-specific details.

## Verification and operations

Check `/health`, anonymous MCP discovery/list/evaluation, and `/.well-known/oauth-protected-resource`. The OAuth resource is the origin; advertise and echo that same identifier through authorization and token exchange. Verify Auth0 approval and Deny, wrong/missing nonce, PKCE/state failures, token expiry, revoked tokens, insufficient scopes, saved history and account deletion. Use two dedicated test accounts to confirm ownership isolation in staging. Local tests cover the underlying behavior but do not prove the external tenant setup.

For OpenAI domain verification, configure `OPENAI_DOMAIN_CHALLENGE` with the exact portal token. `/.well-known/openai-apps-challenge` returns that value as plain text. Do not overwrite another plugin's verification token on a shared hostname.

Enable infrastructure monitoring of availability, response status and latency without request bodies, authorization headers, cookies or query strings. Alert on sustained 5xx responses and OAuth failures; use synthetic `/health` and anonymous tool probes. Optional categorical events support aggregate completion time, question funnel drop-off, confidence change, usefulness and voluntary reassessment. These counters are observational and may include retries; no identifiable user funnel is retained.

Configure edge rate limiting for anonymous tool calls, metrics and OAuth registration. Restrict production admin access. Recheck platform dependency updates with the full gate rather than blindly updating SDK major versions. Current code uses MCP server/core/client 2.x with MCP Apps 2.x; their major versions must remain compatible.

Deploy additive database migrations first. Keep published UI resource URIs and tool schemas compatible while OpenAI reviews updates. Use a new UI URI for incompatible component changes and a new rubric version for scoring changes. Roll back only to a Worker that accepts every rubric version already stored. Once v2 results exist, a v1-only Worker cannot read or export them; use a compatible rollback revision or a forward fix. Retained results must not be rewritten to make an older Worker accept them.

## Deletion and recovery

Deleting an assessment removes its active D1 record. Account deletion advances the owner’s durable authorization version and deletes assessment records atomically. Old connections immediately lose private access and cannot save new data, even while grant cleanup is pending. The scheduled handler retries failed cleanup without caller authentication. Keep the five-minute scheduled trigger from wrangler.jsonc in each deployed configuration, monitor failed scheduled runs, and alert when account_state pending rows persist. Apply migration 0002 before deploying the Worker. Preserve account_state version records during recovery to keep deleted sessions invalid. After cleanup, a fresh Auth0 connection uses the new version; delayed cleanup targets older grants only. New typed-confirmation deletions also erase the owner’s AI Ireland Auth0 sign-in profile; legacy jobs retain their original grant-revocation-only behavior. Google/GitHub accounts and host conversations remain separate. Migration 0004 must be applied before this version.

D1 recovery history may retain deleted data for up to 30 days. Keep a restricted operational record of deletion requests sufficient to reapply them during recovery, without storing assessment answers. Before exposing any restored database, reapply these deletions and verify the affected owner/record is absent. Document the chosen D1 recovery window and operational deletion procedure before launch. Do not restore deleted assessments to active service.

## Account export and identity deletion

The server’s confidential Auth0 client must have a client-credentials grant for the Management API audience `https://<AUTH0_DOMAIN>/api/v2/` with only `read:users` and `delete:users`. Permit the client-credentials grant type if not already enabled. The existing client ID/secret remain server-only; no Management API token is embedded in UI, tool schemas or exports. Tokens are obtained on demand and not logged or persisted. Do not authorize read:user_idp_tokens or broad management permissions. In production, use a tenant/application setup whose blast radius is explicitly reviewed.

Without these permissions, full export fails visibly rather than silently omitting the sign-in profile. Account deletion still removes live D1 answers/preferences and invalidates existing access, but returns pending until identity cleanup succeeds; the scheduled cleanup retries every five minutes. Do not mark it complete manually or erase revocation markers. Monitor scheduled cleanup failures and fix provider configuration. Never run a destructive smoke test on a real user account. Use isolated synthetic accounts and verify the fixture owner only.

`GET /account/export` requires account:export and uses the authenticated owner and returns an attachment. `POST /account/delete` requires the public origin and a form field `confirm=delete`; uppercase, spaces, checkbox values and old confirmation phrases are rejected. The browser session cookie is cleared after accepted deletion. Apply migration 0004 before deploying the new Worker. Its identity-erasure flag defaults to false for legacy cleanup jobs and is set only by new deletion requests; old jobs keep their original revocation-only semantics. Existing website sessions must sign in again to grant account:export; existing MCP connections receive a scoped OAuth challenge when export is requested. Refresh the ChatGPT development connection after deployment so the new privacy/export descriptors and hashed component resource are adopted.

### Review-fix rollout

Browser saving now uses same-origin POST /account/save with the website session, explicit consent and the existing write scope. Verify login then a separate Save, idempotent retry, missing consent, invalid session and cross-origin rejection on staging before treating the browser flow as live-verified.

The account-cleanup coordinator must be deployed with its binding and class migration. Drain any deletion cleanup already running on the previous Worker before rollout; previous versions do not participate in the new coordinator. Avoid rolling back to the uncoordinated deletion implementation. Failed jobs remain pending in D1 and retry through the coordinator on the next scheduled run. Use only isolated fixture identities for live erasure tests.

### Guest completion saving

Apply migration 0005 before deploying the automatic guest-save revision. It creates separate guest session-hash and assessment tables; existing account rows are unchanged. Unclaimed results have no expiry and remain until deleted, as requested by the product owner. Preserve guest deletion tombstones when restoring D1 backups, just as account revocation markers must be preserved. Verify synthetic guest save/retry, private export, wrong-key isolation and deletion without logging recovery keys or real answers. Refresh the ChatGPT connection to discover the two new app-only guest tools. Native ChatGPT recovery and mutation approvals remain live host checks.

## Support and privacy email — 21 October 2026

Cloudflare Email Routing now has an active exact-address rule for
`support@khimba.ai`, forwarding to the same existing verified destination as
`steven@khimba.ai`. The existing Steven rule remains active and the catch-all
remains disabled. No MX/SPF, domain-wide routing or CLI permissions changed.
The Cloudflare dashboard showed the new rule as Active after Save.

This is an inbound forwarding address, not a separate mailbox or a new login.
End-to-end delivery and sending/replying as support@khimba.ai have not been tested
or configured by this change. Public app contact/configuration and the draft
submission author email use support@khimba.ai. Individual publisher identity
remains Steven Kearney, with OpenAI identity verification still separate.
