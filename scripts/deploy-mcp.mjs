import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('../apps/ai-ireland/', import.meta.url));
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const id = /^[0-9a-f]{32}$/i;

function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}

// Copy resource references only. Wrangler keeps the existing runtime variables and secrets.
export function releaseTarget(name, { bindings, compatibility_date, compatibility_flags }) {
  const binding = (key, type) => {
    const found = bindings.find((item) => item.name === key);
    requireValue(found?.type === type, `Missing or incorrect Worker binding: ${key}`);
    return found;
  };
  const origin = binding('PUBLIC_ORIGIN', 'plain_text').text;
  for (const value of [origin, binding('UI_ORIGIN', 'plain_text').text]) {
    const url = new URL(value);
    requireValue(url.protocol === 'https:' && url.origin === value, 'Expected HTTPS origins');
  }
  binding('SESSION_SECRET', 'secret_text');
  const db = binding('DB', 'd1').id;
  const kv = binding('OAUTH_KV', 'kv_namespace').namespace_id;
  const cleanup = binding('ACCOUNT_CLEANUP', 'durable_object_namespace');
  requireValue(uuid.test(db) && id.test(kv), 'Invalid D1 or KV identifier');
  requireValue(
    cleanup.class_name === 'AccountCleanup' &&
      (!cleanup.script_name || cleanup.script_name === name),
    'Expected the existing local AccountCleanup class',
  );
  const ratelimits = [];
  for (const item of bindings) {
    if (['plain_text', 'json', 'secret_text', 'secret_key'].includes(item.type)) continue;
    if (['DB', 'OAUTH_KV', 'ACCOUNT_CLEANUP'].includes(item.name)) continue;
    if (item.type === 'assets' && item.name === 'ASSETS') continue;
    requireValue(item.type === 'ratelimit', 'Unexpected binding. Review it before deploying.');
    ratelimits.push({ name: item.name, namespace_id: item.namespace_id, simple: item.simple });
  }
  requireValue(
    compatibility_date && compatibility_flags?.includes('nodejs_compat'),
    'Expected a Node-compatible Worker',
  );
  return {
    origin,
    config: {
      name,
      main: 'apps/worker/src/index.ts',
      compatibility_date,
      compatibility_flags,
      assets: {
        binding: 'ASSETS',
        directory: 'dist/public',
        run_worker_first: true,
        html_handling: 'auto-trailing-slash',
        not_found_handling: 'none',
      },
      d1_databases: [{ binding: 'DB', database_id: db, migrations_dir: 'migrations' }],
      kv_namespaces: [{ binding: 'OAUTH_KV', id: kv }],
      durable_objects: { bindings: [{ name: 'ACCOUNT_CLEANUP', class_name: 'AccountCleanup' }] },
      migrations: [{ tag: 'v1-account-cleanup', new_sqlite_classes: ['AccountCleanup'] }],
      ratelimits,
    },
  };
}

export function publishVersion(run, readOutput, name, sha) {
  run('versions', 'upload', '--keep-vars', '--message', sha);
  const version = uploadedVersion(readOutput(), name);
  run('d1', 'migrations', 'apply', 'DB', '--remote');
  run('versions', 'deploy', version + '@100%', '--yes', '--message', sha);
  return version;
}

function uploadedVersion(output, name) {
  const events = output
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  const uploads = events.filter((event) => event.type === 'version-upload');
  requireValue(
    uploads.length === 1 && uuid.test(uploads[0].version_id),
    'Missing unique Worker version ID',
  );
  requireValue(
    uploads[0].worker_name === name && !uploads[0].worker_name_overridden,
    'Unexpected Worker target',
  );
  return uploads[0].version_id;
}

export async function verifyMcp(origin, widgetHtml, request = fetch) {
  const options = { redirect: 'error', signal: AbortSignal.timeout(15000) };
  const health = await request(origin + '/health', options);
  requireValue(health.ok && (await health.json()).status === 'ok', 'Health check failed');
  const response = await request(origin + '/mcp', {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
  });
  requireValue(response.ok, 'MCP discovery failed');
  const body = await response.text();
  const raw = body.match(/^data: *(.+)$/m)?.[1] ?? body;
  const tools = JSON.parse(raw).result.tools;
  for (const name of ['get_assessment', 'evaluate_assessment', 'save_assessment']) {
    requireValue(
      tools.some((tool) => tool.name === name),
      `Missing MCP tool: ${name}`,
    );
  }
  const renderer = tools.find((tool) => tool.name === 'render_assessment');
  const hash = createHash('sha256').update(widgetHtml).digest('hex');
  requireValue(
    renderer?._meta?.ui?.resourceUri === `ui://ai-ireland/assessment-${hash}.html`,
    'Live widget does not match the build',
  );
}

async function deploy() {
  const {
    CLOUDFLARE_ACCOUNT_ID: account,
    CLOUDFLARE_WORKER_NAME: name,
    CLOUDFLARE_API_TOKEN: token,
    GITHUB_SHA: sha,
  } = process.env;
  requireValue(
    process.env.GITHUB_REF === 'refs/heads/main' &&
      process.env.GITHUB_EVENT_NAME === 'workflow_dispatch',
    'Use the manual action on main',
  );
  requireValue(
    id.test(account ?? '') && /^[a-z0-9][a-z0-9_-]*$/.test(name ?? '') && token,
    'Invalid Cloudflare deployment settings',
  );
  const url = `https://api.cloudflare.com/client/v4/accounts/${account}/workers/scripts/${name}`;
  const response = await fetch(url + '/settings', {
    headers: { Authorization: 'Bearer ' + token },
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  requireValue(response.ok, `Cannot read existing Worker settings (HTTP ${response.status})`);
  const { config, origin } = releaseTarget(name, (await response.json()).result);
  const { widgetHtml } = await import('../apps/ai-ireland/apps/worker/src/ui.generated.ts');
  const file = join(app, '.wrangler-release.json');
  const output = join(process.env.RUNNER_TEMP, 'mcp-upload.ndjson');
  const run = (...args) =>
    execFileSync('node_modules/.bin/wrangler', [...args, '--config', file], {
      cwd: app,
      stdio: 'inherit',
      env: { ...process.env, WRANGLER_OUTPUT_FILE_PATH: output },
    });
  writeFileSync(file, JSON.stringify(config), { flag: 'wx', mode: 0o600 });
  try {
    writeFileSync(output, '', { flag: 'wx' });
    const version = publishVersion(run, () => readFileSync(output, 'utf8'), name, sha);
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `Deployed ${sha} to ${name}, version ${version}.\n\n`,
    );
    for (let attempt = 1; ; attempt++) {
      try {
        await verifyMcp(origin, widgetHtml);
        break;
      } catch (error) {
        if (attempt === 6) throw error;
        await delay(5000);
      }
    }
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `Verified health, MCP discovery and widget at ${origin}/mcp.\n`,
    );
  } finally {
    rmSync(file);
  }
}

if (import.meta.main) await deploy();
