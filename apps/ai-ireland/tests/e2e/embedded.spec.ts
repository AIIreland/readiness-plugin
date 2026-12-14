import { expect, test } from '@playwright/test';
import { questionnaire, evaluate } from '@ai-ireland/domain';
import { CLIENT_BUILD, renderedViewSchema, RUBRIC_VERSION } from '@ai-ireland/contracts';
import type { Assessment } from '@ai-ireland/contracts';
import { z } from 'zod';

test('default tool flow opens illustrated choices and resumes explicit answers without requiring personalisation', async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  async function call(name: string, args: Record<string, unknown>) {
    const response = await request.post('/mcp', {
      headers: { Accept: 'application/json,text/event-stream' },
      data: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } },
    });
    expect(response.status()).toBe(200);
    const raw = await response.text();
    const parsed: unknown = JSON.parse(
      raw.startsWith('event:')
        ? (raw
            .split('\n')
            .find((line) => line.startsWith('data: '))
            ?.slice(6) ?? '{}')
        : raw,
    );
    return z.object({ result: z.object({ structuredContent: z.unknown() }) }).parse(parsed).result
      .structuredContent;
  }
  const welcome = renderedViewSchema.parse(
    await call('render_assessment', { view: { screen: 'welcome' } }),
  );
  expect(welcome.view).toEqual({ screen: 'welcome' });
  const questions = await call('get_assessment', { track: 'personal' });
  const resumed = renderedViewSchema.parse(
    await call('render_assessment', {
      view: {
        assessment: { rubricVersion: RUBRIC_VERSION, track: 'personal', answers: { use: '2' } },
        questionnaire: questions,
        result: null,
      },
    }),
  );
  const welcomePayload = JSON.stringify(welcome).replaceAll('<', '\\u003c');
  const resumedPayload = JSON.stringify(resumed).replaceAll('<', '\\u003c');
  // Exercise the deployed self-contained bundle under an iframe sandbox and a
  // restrictive CSP: no remote assets, fetches or unsafe-eval are available.
  await page.route('**/preview', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        'Content-Security-Policy':
          "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:",
      },
    });
  });
  await page.route('**/illustrated-host', (route) =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Illustrated test host</title><body><button id="resume">Resume assessment</button><iframe title="AI Ireland" sandbox="allow-scripts allow-same-origin" src="/preview" style="width:100%;height:1200px;border:0"></iframe><script>
      const frame=document.querySelector('iframe');
      function deliver(view){frame.contentWindow.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:view}},'*');}
      document.querySelector('#resume').addEventListener('click',()=>deliver(${resumedPayload}));
      addEventListener('message',event=>{
        if(event.source!==frame.contentWindow) return;
        const m=event.data; let result={};
        if(m.method==='ui/initialize') result={protocolVersion:m.params.protocolVersion,hostInfo:{name:'Illustrated host',version:'1'},hostCapabilities:{serverTools:{},updateModelContext:{}},hostContext:{theme:'light',displayMode:'inline',availableDisplayModes:['inline','fullscreen'],containerDimensions:{maxWidth:768,maxHeight:undefined}}};
        else if(m.method==='ui/notifications/initialized'){deliver(${welcomePayload});return;}
        else if(m.method==='ui/request-display-mode') {document.body.dataset.mode=m.params.mode; result={mode:m.params.mode};}
        else if(m.method==='tools/call') { if(Object.hasOwn(m.params._meta?.['ai-ireland/client']?.container??{},'maxHeight')) {event.source.postMessage({jsonrpc:'2.0',id:m.id,error:{code:-32000,message:'Metadata must contain only JSON values'}},'*');return;} document.body.dataset.clientBuild=m.params._meta?.['ai-ireland/client']?.build; result={structuredContent:${JSON.stringify(questionnaire('personal'))},_meta:{'ai-ireland/client':{layout:'compact',input:'touch',motion:'standard',platform:'mobile',locale:'en-IE'}}}; }
        if(m.id!==undefined) event.source.postMessage({jsonrpc:'2.0',id:m.id,result},'*');
      });
      </script></body></html>`,
    }),
  );
  await page.goto('/illustrated-host');
  const frame = page.frameLocator('iframe');
  await expect(frame.getByRole('button', { name: /^Assess myself/ })).toBeVisible();
  await expect(frame.getByRole('img', { name: 'AI Ireland', exact: true })).toHaveCount(0);
  await expect(frame.locator('.track-card-art')).toHaveCount(2);
  expect(
    await frame
      .locator('.track-card-art')
      .evaluateAll((images) =>
        images.every(
          (image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0,
        ),
      ),
  ).toBe(true);
  await frame.getByRole('button', { name: /^Assess myself/ }).click();
  await expect(frame.getByRole('button', { name: 'Skip confidence question' })).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-client-build', CLIENT_BUILD);
  await expect(frame.locator('html')).toHaveAttribute('data-client-input', 'touch');
  await expect(page.locator('body')).not.toHaveAttribute('data-mode');
  await page.getByRole('button', { name: 'Resume assessment' }).click();
  await expect(frame.getByRole('heading', { name: 'How do you ask AI for help?' })).toBeVisible();
  await expect(frame.getByText('Question 2 of 6')).toBeVisible();
  await frame.getByRole('button', { name: 'Change assessment' }).click();
  await frame.getByRole('button', { name: /^Assess myself/ }).click();
  await expect(frame.getByText('Question 2 of 6')).toBeVisible();
  const utilities = frame.getByRole('navigation', { name: 'Assessment navigation' });
  await expect(utilities.getByRole('button')).toHaveCount(5);
  await expect(frame.locator('.app-footer')).toHaveCount(0);
  await expect(utilities.getByRole('button', { name: 'Skip this question' })).toHaveText('');
  await expect(utilities.getByRole('button', { name: 'Privacy & my data' })).toHaveText('');
  const compactness = await frame.locator('.assessment').evaluate((root) => {
    const nav = root.querySelector('nav');
    const alternative = root.querySelector('.choice-alternatives');
    if (!nav || !alternative) throw new Error('Missing question utilities');
    return {
      height: root.getBoundingClientRect().height,
      utilityHeight: nav.getBoundingClientRect().height,
      gap: nav.getBoundingClientRect().top - alternative.getBoundingClientRect().bottom,
    };
  });
  expect(compactness.height).toBeLessThanOrEqual(720);
  expect(compactness.utilityHeight).toBe(44);
  expect(compactness.gap).toBeLessThanOrEqual(52);
  for (const button of await utilities.getByRole('button').all()) {
    const target = await button.evaluate((element) => {
      const { width, height } = element.getBoundingClientRect();
      return { width, height };
    });
    expect(target.width).toBeGreaterThanOrEqual(44);
    expect(target.height).toBeGreaterThanOrEqual(44);
  }

  await expect(page.locator('body')).not.toHaveAttribute('data-mode');
  const art = frame.locator('.step-art img');
  await expect(art).toBeVisible();
  expect(
    await art.evaluate(
      (image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0,
    ),
  ).toBe(true);
  await frame.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(
    frame.getByRole('button', { name: 'I use it regularly for useful tasks' }),
  ).toHaveAttribute('aria-pressed', 'true');
  const sectionHeight = await frame
    .locator('.assessment-step')
    .evaluate((section) => section.getBoundingClientRect().height);
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  const questionHeights: number[] = [];
  for (let step = 0; step < 6; step++) {
    await frame
      .locator('.choices button')
      .first()
      .evaluate((button) => {
        if (button instanceof HTMLButtonElement) button.click();
      });
    await expect(frame.locator('h1')).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const height = await frame
      .locator('.assessment-step')
      .evaluate((section) => section.getBoundingClientRect().height);
    if (step < 5) questionHeights.push(height);
    else expect(height).toBeLessThan(sectionHeight - 80);
  }
  expect(questionHeights).toEqual(Array.from({ length: 5 }, () => sectionHeight));
});

test('complete plans expand in place without opening host surfaces', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const input: Assessment = {
    rubricVersion: RUBRIC_VERSION,
    track: 'personal',
    answers: {
      use: '2',
      prompting: '2',
      checking: '2',
      safety: '2',
      access: '2',
      improvement: '2',
    },
    painPoint: 'public meeting agendas',
  };
  const view = {
    assessment: input,
    questionnaire: questionnaire('personal'),
    result: evaluate(input),
  };
  const payload = JSON.stringify({ view }).replaceAll('<', '\\u003c');
  await page.route('**/test-host', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="en"><title>Test MCP Apps host</title><body><iframe title="Readiness app" src="/preview" style="width:100%;height:1100px;border:0"></iframe><script>
      addEventListener('message', event => {
        const frame = document.querySelector('iframe');
        if (event.source !== frame.contentWindow) return;
        const message = event.data;
        if (message.method === 'ui/initialize') {
          event.source.postMessage({ jsonrpc:'2.0', id:message.id, result:{
            protocolVersion:message.params.protocolVersion, hostInfo:{name:'Test host',version:'1.0.0'},
            hostCapabilities:{serverTools:{},updateModelContext:{},message:{}},
            hostContext:{theme:'light',displayMode:'inline',availableDisplayModes:['inline','fullscreen']}
          } }, '*');
        } else if (message.method === 'ui/notifications/initialized') {
          event.source.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:${payload}}}, '*');
        } else if (message.method === 'ui/request-display-mode') {
          document.body.dataset.mode=message.params.mode;
          event.source.postMessage({jsonrpc:'2.0',id:message.id,result:{mode:message.params.mode}}, '*');
        } else if (message.id !== undefined) {
          event.source.postMessage({jsonrpc:'2.0',id:message.id,result:{}}, '*');
        }
      });
    </script></body></html>`,
    }),
  );
  await page.goto('/test-host');
  const frame = page.frameLocator('iframe');
  await expect(frame.getByRole('heading', { name: 'Building', exact: true })).toBeVisible();
  await expect(frame.getByText('Your readiness snapshot', { exact: true })).toHaveCount(0);
  await expect(frame.locator('.plan-meta')).toHaveCount(0);
  await expect(frame.getByText(view.result.explanation, { exact: true })).not.toBeVisible();
  await frame.getByText('Why this result?', { exact: true }).click();
  await expect(frame.getByText(view.result.explanation, { exact: true })).toBeVisible();
  await frame.getByText('Why this result?', { exact: true }).click();
  await expect(frame.getByRole('heading', { name: 'Try it with a useful task' })).toHaveCount(0);
  await expect(frame.getByRole('textbox')).toHaveCount(0);
  await frame.getByRole('button', { name: 'View complete plan' }).click();
  await expect(page.locator('body')).not.toHaveAttribute('data-mode');
  await expect(frame.getByRole('heading', { name: 'Try it with a useful task' })).toBeVisible();
  await frame.getByRole('button', { name: 'Show less' }).click();
  await expect(page.locator('body')).not.toHaveAttribute('data-mode');
  await expect(frame.getByRole('heading', { name: 'Try it with a useful task' })).toHaveCount(0);
  const edit = frame.getByRole('button', { name: 'Review and edit answers' });
  await expect(edit).toHaveAttribute('title', 'Review and edit answers');
  await expect(edit).toHaveText('');
  const target = await edit.evaluate((element) => {
    const { width, height } = element.getBoundingClientRect();
    return { width, height };
  });
  expect(target.width).toBeGreaterThanOrEqual(44);
  expect(target.height).toBeGreaterThanOrEqual(44);
  await edit.focus();
  await edit.press('Enter');
  await expect(
    frame.getByRole('heading', { name: 'How often do you use generative AI?' }),
  ).toBeVisible();
  await frame.getByRole('button', { name: 'Change assessment' }).click();
  await expect(frame.getByRole('button', { name: 'Assess myself', exact: true })).toBeVisible();
});
