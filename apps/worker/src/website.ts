import type { KVNamespace } from '@cloudflare/workers-types';
import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';
import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import { PRIVACY_ANSWERS, PRIVACY_SOURCES } from '@ai-ireland/contracts';
import type { AssessmentSummary, SavedAssessment } from '@ai-ireland/contracts';
import { widgetStyles } from './ui.generated';
import { marketingPage } from './site';
import { escapeHtml } from './html';
export { escapeHtml } from './html';
import { archivePage } from './archive';
export function page(title: string, content: string): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" type="image/png" href="/brand/ai-ireland.png"><title>${escapeHtml(title)} · AI Ireland</title><style>${widgetStyles}</style></head><body class="account-site"><div class="account-shell"><header class="account-masthead"><a class="account-brand" href="/"><img class="account-logo" src="/brand/ai-ireland.png" alt="AI Ireland" width="480" height="466"></a><nav aria-label="AI Ireland"><a href="/preview">Assessment</a><a href="/account">My assessments</a></nav></header><div class="account-layout"><aside class="account-intro"><p class="account-kicker">Your next chapter with AI</p><h2>A little clarity.<br>A confident next step.</h2><p>Practical guidance, at your pace. Your progress and privacy, in your hands.</p><div class="account-orbit" aria-hidden="true"></div></aside><main class="account-panel">${content}</main></div><footer class="account-footer"><span>AI Ireland · Learn. Try. Grow.</span><nav aria-label="Information"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/support">Support</a></nav></footer></div></body></html>`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
        'Content-Security-Policy':
          "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      },
    },
  );
}
export function publicPage(
  path: string,
  supportEmail: string,
  search = '',
  publisherName = '',
): Response | null {
  const archive = archivePage(path, search);
  if (archive) return archive;
  const marketing = marketingPage(path);
  if (marketing) return marketing;
  const publisherDetails = `${publisherName !== '' ? `<p>AI Ireland is provided by ${escapeHtml(publisherName)}.</p>` : ''}${supportEmail !== '' ? `<p>Support and privacy requests: <a href="mailto:${escapeHtml(supportEmail)}">${escapeHtml(supportEmail)}</a>.</p>` : ''}`;
  switch (path) {
    case '/privacy':
      return page(
        'Privacy',
        `<h1>Privacy &amp; GDPR</h1>${publisherDetails}${PRIVACY_ANSWERS.map((item) => `<details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join('')}<p><a href="/account">Download data or delete my account</a> · <a href="/support">Make a privacy request</a></p><p>${PRIVACY_SOURCES.map((source) => `<a href="${source.url}">${escapeHtml(source.title)}</a>`).join(' · ')}</p><p>Completed guest assessments are saved in AI Ireland’s database until you delete them using your private recovery key. Guest keys are hashed in the database; losing the key prevents ownership verification. The ChatGPT conversation and host-managed widget state remain subject to your host’s data settings.</p><p>Completing the illustrated assessment, or choosing Save, stores your full assessment answers, optional task description, confidence responses, any confirmed professional context, versioned result, action plan, and account identifier until you delete them. Account connection alone does not save answers. If you change plugin settings, we separately store your preferred assessment and whether to include optional confidence questions. Personalisation uses a small professional summary you confirm: role, industry, team size, tools, goal, workflow and explanation style, as applicable. ChatGPT may suggest this from context it already has, depending on your settings. AI Ireland does not have direct access to your ChatGPT memory store and does not request memory exports or unrelated profile details. You can use general questions or remove context from the current assessment; removing it does not delete ChatGPT memories or previously saved records. Native form progress, including any confirmed context, is returned to your host in signed continuation state that expires after ten minutes per step; it is not saved in our database.</p><p>Cloudflare processes application requests and stores saved assessments in an EU-jurisdiction D1 database. Cloudflare KV stores OAuth clients, grants, and encrypted authorization transactions. Auth0 handles sign-in. ChatGPT or your chosen MCP host receives the assessment information needed for the conversation. These providers’ processing is not represented as entirely EU-resident.</p><p>We do not log answer content, credentials, or tokens or send assessment content to marketing services. When enabled, anonymous usage counts include track, question category, duration bucket, confidence change, and usefulness feedback; they contain no answers or account identity. Technical client context (host name/version and optional user-agent hints, language/timezone, display and container size, safe areas, input and motion preferences, and supported bridge features) is sent with requests to adapt the interface and diagnose compatibility. This context is transient and is not added to saved assessment answers. When metrics are configured, only coarse client categories and feature flags are recorded; raw user agents, exact dimensions, language/timezone, account/conversation identifiers and location are not included in those metrics. Missing client hints do not restrict access or affect readiness scores. No audio or video is recorded by this app. Dictation, where available, is handled by your host.</p><p>Delete individual assessments or all AI Ireland account data in My assessments or through the connected tools. Active database records are deleted immediately; D1 recovery history can retain deleted data for up to 30 days. A recovery procedure must reapply deletion requests before restored data becomes available.</p><p>Avoid sharing secrets, government identifiers, payment-card data, personal medical details, or confidential company information. Automated checks cannot detect all restricted information.</p><p>A minimal account identifier, authorization version and cleanup status remain to prevent deleted sessions from regaining access and to complete grant revocation. These records contain no assessment answers. The AI Ireland Auth0 sign-in profile is included in account deletion; your host conversation and Google/GitHub accounts are managed separately.</p>`,
      );
    case '/terms':
      return page(
        'Terms',
        `<h1>Terms</h1>${publisherDetails}<p>AI Ireland provides educational, directional guidance based on self-reported information. Results are not certification, professional advice, or an independently verified company assessment.</p><p>You remain responsible for checking AI outputs, obtaining workplace permission, and choosing appropriate tools and data. Company results reflect one respondent’s perspective.</p><p>AI Ireland is an independent service. Product names identify tools people may use and do not imply endorsement.</p>`,
      );
    case '/support':
      return page(
        'Support',
        `<h1>Support</h1>${publisherDetails}<p>You can review answers, rerun an assessment, or ask ChatGPT to explain a result. Completed illustrated assessments save automatically, including for guests. Keep your private recovery key to recover, export or delete guest results. Sign in and explicitly save to link a result to your account.</p><p>${supportEmail !== '' ? 'Include a description of the problem without assessment answers, passwords, or tokens.' : 'A support contact must be configured before public launch.'}</p>`,
      );
    default:
      return null;
  }
}
export function accountPage(records: AssessmentSummary[]): Response {
  return page(
    'My assessments',
    `<h1>My assessments</h1>${records.length !== 0 ? `<ul class="saved-list" role="list">${records.map((record) => `<li><a class="saved-choice" href="/account/assessment/${record.id}">${escapeHtml(record.track)} · ${escapeHtml(record.stage ?? 'Starter guidance')} · ${escapeHtml(record.createdAt.slice(0, 10))}</a></li>`).join('')}</ul>` : '<p>You have no saved assessments yet. Choose Save at the end of an assessment in ChatGPT.</p>'}<h2>Privacy &amp; my data</h2><p><a href="/privacy">GDPR and privacy questions</a> · <a href="/support">Make a privacy request</a></p><p><a class="account-cta" href="/account/export" download="ai-ireland-data.json">Download all my data (JSON)</a></p><form method="post" action="/account/logout"><button class="secondary">Sign out</button></form><details><summary>Delete all AI Ireland account data</summary><p>This deletes all saved assessments and preferences and revokes connected access. Your AI Ireland sign-in profile is also deleted. Your ChatGPT conversation and Google/GitHub accounts remain separate. A minimal security marker remains and recovery history may retain deleted data for up to 30 days. Provider cleanup is retried if needed.</p><form method="post" action="/account/delete"><label for="delete-confirm">Type delete to permanently delete your account</label><input id="delete-confirm" type="text" name="confirm" pattern="delete" required autocomplete="off" autocapitalize="none" spellcheck="false"><button>Delete my account permanently</button></form></details>`,
  );
}
export function recordPage(record: SavedAssessment): Response {
  return page(
    'Saved assessment',
    `<h1>${escapeHtml(record.result.stage ?? 'Starter guidance')}</h1><p>${escapeHtml(record.result.explanation)}</p>${typeof record.result.respondentNote === 'string' && record.result.respondentNote !== '' ? `<p>${escapeHtml(record.result.respondentNote)}</p>` : ''}<h2>Your 30-day plan</h2><ol class="plan" role="list">${record.result.actions.map((action) => `<li><span class="plan-meta"><span class="muted">Week ${String(action.week)} · ${String(action.minutes)} minutes</span></span><h3>${escapeHtml(action.title)}</h3><p>${escapeHtml(action.task)}</p><details class="plan-example"><summary>See an example</summary><p>${escapeHtml(action.example)}</p></details><p>Done when: ${escapeHtml(action.doneWhen)}</p></li>`).join('')}</ol><p>${escapeHtml(record.result.exercise)}</p><details><summary>Full saved answers</summary><ul>${record.result.evidence.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul><dl class="assessment-details"><dt>Your task</dt><dd>${escapeHtml(record.assessment.painPoint ?? 'Not provided')}</dd><dt>Confidence before / after</dt><dd>${escapeHtml(String(record.assessment.confidenceBefore ?? '—'))} / ${escapeHtml(String(record.assessment.confidenceAfter ?? '—'))}</dd>${Object.entries(
      record.assessment.context ?? {},
    )
      .filter(([key]) => key !== 'confirmed')
      .map(
        ([key, value]) =>
          `<dt>${escapeHtml(key.replaceAll(/([A-Z])/g, ' $1'))}</dt><dd>${escapeHtml((Array.isArray(value) ? value.join(', ') : String(value)).replaceAll('_', ' '))}</dd>`,
      )
      .join(
        '',
      )}</dl><p class="muted">Rubric ${escapeHtml(record.assessment.rubricVersion)}</p></details><form method="post" action="/account/assessment/${record.id}/delete"><button>Delete this assessment</button></form>`,
  );
}
const flowSchema = z.object({
  state: z.string(),
  verifier: z.string(),
  clientId: z.string().min(1),
});
const accessSchema = z.object({ access_token: z.string(), expires_in: z.number().positive() });
export function cookie(request: Request, name: string): string | null {
  return (
    request.headers
      .get('Cookie')
      ?.split(';')
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${name}=`))
      ?.slice(name.length + 1) ?? null
  );
}
export async function websiteLogin(
  request: Request,
  options: { origin: string; secret: string; oauth: OAuthHelpers; clients: KVNamespace },
): Promise<Response> {
  const { origin, secret, oauth } = options;
  if (secret.length < 32)
    return page(
      'Sign-in unavailable',
      '<h1>Sign-in is not available yet</h1><p>Account connection is not configured yet. You can still complete both assessments and see your full results as a guest.</p><p><a href="/preview">Return to assessment</a></p>',
    );
  const key = new TextEncoder().encode(secret);
  const path = new URL(request.url).pathname;
  if (path === '/account/login') {
    const mapping = `website-client:${origin}`;
    const registered = await options.clients.get(mapping);
    let client =
      typeof registered === 'string' && registered !== ''
        ? await oauth.lookupClient(registered)
        : null;
    if (!client) {
      client = await oauth.createClient({
        clientName: 'AI Ireland website',
        redirectUris: [`${origin}/account/callback`],
        tokenEndpointAuthMethod: 'none',
        grantTypes: ['authorization_code'],
        responseTypes: ['code'],
      });
      await options.clients.put(mapping, client.clientId);
    }
    const clientId = client.clientId;
    const state = crypto.randomUUID();
    const verifier = crypto.randomUUID() + crypto.randomUUID();
    const challenge = btoa(
      String.fromCharCode(
        ...new Uint8Array(
          await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)),
        ),
      ),
    )
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const flow = await new SignJWT({ state, verifier, clientId })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('10m')
      .sign(key);
    const url = new URL('/authorize', origin);
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: `${origin}/account/callback`,
      response_type: 'code',
      scope: 'assessments:read assessments:write account:export account:delete',
      resource: origin,
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    }).toString();
    return new Response(null, {
      status: 302,
      headers: {
        Location: url.href,
        'Set-Cookie': `__Host-login=${flow}; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=600`,
      },
    });
  }
  const flow = cookie(request, '__Host-login');
  if (!(typeof flow === 'string' && flow !== ''))
    return new Response('Sign-in expired. Please start again.', { status: 400 });
  try {
    const { payload } = await jwtVerify(flow, key, { algorithms: ['HS256'] });
    const data = flowSchema.parse(payload);
    const url = new URL(request.url);
    if (
      url.searchParams.get('state') !== data.state ||
      !(typeof url.searchParams.get('code') === 'string' && url.searchParams.get('code') !== '')
    )
      return new Response('Sign-in could not be verified.', { status: 400 });
    const token = await fetch(`${origin}/oauth/token`, {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: url.searchParams.get('code') ?? '',
        client_id: data.clientId,
        redirect_uri: `${origin}/account/callback`,
        code_verifier: data.verifier,
        resource: origin,
      }),
    });
    if (!token.ok) return new Response('Sign-in failed. Please start again.', { status: 400 });
    const access = accessSchema.parse(await token.json());
    const headers = new Headers({ Location: '/account' });
    headers.append(
      'Set-Cookie',
      `__Host-session=${access.access_token}; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=${String(Math.min(access.expires_in, 3600))}`,
    );
    headers.append(
      'Set-Cookie',
      '__Host-login=; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
    );
    return new Response(null, { status: 302, headers });
  } catch {
    return new Response('Sign-in could not be verified. Please start again.', { status: 400 });
  }
}
