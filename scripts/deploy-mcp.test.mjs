import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { publishVersion, releaseTarget, verifyMcp } from './deploy-mcp.mjs';

const origin = 'https://mcp.example.org';
const worker = 'test-worker';
const version = '12345678-1234-1234-1234-123456789abc';
const settings = {
  compatibility_date: '2026-10-01',
  compatibility_flags: ['nodejs_compat'],
  bindings: [
    { name: 'DB', type: 'd1', id: version },
    { name: 'OAUTH_KV', type: 'kv_namespace', namespace_id: 'a'.repeat(32) },
    { name: 'ACCOUNT_CLEANUP', type: 'durable_object_namespace', class_name: 'AccountCleanup' },
    { name: 'SESSION_SECRET', type: 'secret_text', text: 'private' },
    { name: 'PUBLIC_ORIGIN', type: 'plain_text', text: origin },
    { name: 'UI_ORIGIN', type: 'plain_text', text: origin },
    {
      name: 'ASSESSMENT_RATE_LIMIT',
      type: 'ratelimit',
      namespace_id: '123',
      simple: { limit: 120, period: 60 },
    },
  ],
};
test('references existing resources without copying secrets, vars or routes', () => {
  const target = releaseTarget(worker, settings);
  assert.equal(target.origin, origin);
  assert.equal(target.config.d1_databases[0].database_id, version);
  assert.equal(target.config.kv_namespaces[0].id, 'a'.repeat(32));
  assert.equal(target.config.ratelimits[0].simple.limit, 120);
  assert.doesNotMatch(
    JSON.stringify(target.config),
    /private|example.org|routes|triggers|account_id/,
  );
});
test('rejects missing bindings, unsupported resources and invalid origins', () => {
  const check = (bindings) => assert.throws(() => releaseTarget(worker, { ...settings, bindings }));
  for (const binding of settings.bindings.slice(0, 6))
    check(settings.bindings.filter((item) => item !== binding));
  check([...settings.bindings, { type: 'queue', name: '-extra' }]);
  for (const [index, patch] of [
    [0, { id: 'invalid' }],
    [2, { script_name: 'another' }],
    [4, { text: 'http://example.org' }],
  ]) {
    const bindings = structuredClone(settings.bindings);
    Object.assign(bindings[index], patch);
    check(bindings);
  }
});
const event = JSON.stringify({ type: 'version-upload', version_id: version, worker_name: worker });
test('deploys only the uploaded version after remote migrations', () => {
  const calls = [];
  assert.equal(
    publishVersion(
      (...args) => calls.push(args),
      () => event,
      worker,
      'sha',
    ),
    version,
  );
  assert.deepEqual(calls, [
    ['versions', 'upload', '--keep-vars', '--message', 'sha'],
    ['d1', 'migrations', 'apply', 'DB', '--remote'],
    ['versions', 'deploy', version + '@100%', '--yes', '--message', 'sha'],
  ]);
});
test('ambiguous or mismatched uploads block migrations and deployment', () => {
  for (const data of [
    '{}',
    event + '\n' + event,
    event.replace(worker, 'other'),
    event.replace(version, 'bad'),
  ]) {
    const calls = [];
    assert.throws(() =>
      publishVersion(
        (command) => calls.push(command),
        () => data,
        worker,
        'sha',
      ),
    );
    assert.deepEqual(calls, ['versions']);
  }
});
test('failed migration leaves traffic untouched', () => {
  const calls = [];
  assert.throws(
    () =>
      publishVersion(
        (command) => {
          calls.push(command);
          if (command === 'd1') throw Error('migration failed');
        },
        () => event,
        worker,
        'sha',
      ),
    /migration failed/,
  );
  assert.deepEqual(calls, ['versions', 'd1']);
});
const hash = createHash('sha256').update('widget').digest('hex');
for (const sse of [true, false])
  test('checks live widget and MCP tools over ' + (sse ? 'SSE' : 'JSON'), async () => {
    const request = async (url, options) => {
      if (url === origin + '/health') return Response.json({ status: 'ok' });
      assert.equal(url, origin + '/mcp');
      assert.equal(JSON.parse(options.body).method, 'tools/list');
      const tools = ['get_assessment', 'evaluate_assessment', 'save_assessment'].map((name) => ({
        name,
      }));
      tools.push({
        name: 'render_assessment',
        _meta: { ui: { resourceUri: 'ui://ai-ireland/assessment-' + hash + '.html' } },
      });
      const data = JSON.stringify({ result: { tools } });
      return new Response(sse ? 'event: message\ndata: ' + data + '\n\n' : data);
    };
    await verifyMcp(origin, 'widget', request);
    await assert.rejects(verifyMcp(origin, 'stale', request), /widget/);
    await assert.rejects(
      verifyMcp(origin, 'widget', async () => new Response(null, { status: 503 })),
      /Health/,
    );
  });
