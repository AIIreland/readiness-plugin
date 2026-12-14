import { expect, test } from '@playwright/test';
import { questionnaire } from '@ai-ireland/domain';
import { RUBRIC_VERSION, assessmentSchema, resultSchema } from '@ai-ireland/contracts';
import { z } from 'zod';
const resultContextSchema = z.object({ assessment: assessmentSchema, result: resultSchema });
for (const advertised of [false, true]) {
  test(`assessment progresses when model context is ${advertised ? 'advertised but rejected' : 'unsupported'}`, async ({
    page,
  }) => {
    const view = {
      assessment: { track: 'personal', rubricVersion: RUBRIC_VERSION, answers: {} },
      questionnaire: questionnaire('personal'),
      result: null,
    };
    await page.route('**/capability-host', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><title>Capability test host</title><body><iframe title="Readiness" src="/preview" style="width:100%;height:1100px;border:0"></iframe><script>
      addEventListener('message', event => {
        const frame=document.querySelector('iframe'); if(event.source!==frame.contentWindow) return;
        const m=event.data;
        if(m.method==='ui/initialize') event.source.postMessage({jsonrpc:'2.0',id:m.id,result:{protocolVersion:m.params.protocolVersion,hostInfo:{name:'Capability host',version:'1'},hostCapabilities:{serverTools:{},${advertised ? 'updateModelContext:{},' : ''}},hostContext:{theme:'light',displayMode:'inline',availableDisplayModes:['inline','fullscreen']}}},'*');
        else if(m.method==='ui/notifications/initialized') event.source.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:${JSON.stringify(view)}}},'*');
        else if(m.method==='ui/update-model-context') event.source.postMessage({jsonrpc:'2.0',id:m.id,error:{code:-32601,message:'Method not found'}},'*');
        else if(m.method==='ui/request-display-mode') { document.body.dataset.mode=m.params.mode; event.source.postMessage({jsonrpc:'2.0',id:m.id,result:{mode:m.params.mode}},'*'); }
        else if(m.id!==undefined) event.source.postMessage({jsonrpc:'2.0',id:m.id,result:{}},'*');
      });
    </script></body></html>`,
      }),
    );
    await page.goto('/capability-host');
    const frame = page.frameLocator('iframe');
    await frame.getByRole('button', { name: 'Skip confidence question' }).click();
    await expect(
      frame.getByRole('heading', { name: 'How often do you use generative AI?' }),
    ).toBeVisible();
    await expect(page.locator('body')).not.toHaveAttribute('data-mode');
    await expect(frame.getByRole('alert')).toHaveCount(0);
  });
}

test('the full wizard stays responsive while host context acknowledgements are held', async ({
  page,
}) => {
  const view = {
    assessment: { track: 'personal', rubricVersion: RUBRIC_VERSION, answers: {} },
    questionnaire: questionnaire('personal'),
    result: null,
  };
  await page.route('**/slow-context-host', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Slow context host</title><body><button id="release">Acknowledge context</button><iframe title="Readiness" src="/preview" style="width:100%;height:1200px;border:0"></iframe><script>
      const frame=document.querySelector('iframe'); let pending; let released=false; let requests=0; let dataCalls=0;
      document.querySelector('#release').onclick=()=>{released=true;if(pending)pending.source.postMessage({jsonrpc:'2.0',id:pending.data.id,result:{}},'*');};
      addEventListener('message',async event=>{
        if(event.source!==frame.contentWindow)return;const m=event.data;let result={};
        if(m.method==='ui/initialize')result={protocolVersion:m.params.protocolVersion,hostInfo:{name:'Slow context host',version:'1'},hostCapabilities:{serverTools:{},updateModelContext:{}},hostContext:{theme:'light',displayMode:'inline',availableDisplayModes:['inline','fullscreen']}};
        else if(m.method==='ui/notifications/initialized'){event.source.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:${JSON.stringify(view)}}},'*');return;}
        else if(m.method==='ui/update-model-context'){document.body.dataset.contextRequests=String(++requests);document.body.dataset.context=JSON.stringify(m.params.structuredContent);if(!released){pending=event;return;}}
        else if(m.method==='tools/call' && m.params.name!=='record_event'){document.body.dataset.dataCalls=String(++dataCalls);const response=await fetch(m.params.name==='save_assessment'?'/account/save':'/public/tools/'+m.params.name,{method:'POST',headers:{'Content-Type':'application/json',...(m.params.name==='save_assessment'?{'X-AI-Ireland-Guest-Key':m.params._meta['ai-ireland/guest-key']}:{})},body:JSON.stringify(m.params.arguments)});result={structuredContent:await response.json()};}
        if(m.id!==undefined)event.source.postMessage({jsonrpc:'2.0',id:m.id,result},'*');
      });
    </script></body></html>`,
    }),
  );
  await page.goto('/slow-context-host');
  const frame = page.frameLocator('iframe');
  await frame.getByRole('button', { name: 'Skip confidence question' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-context-requests', '1');
  await frame.locator('.choices button').nth(1).click();
  await frame.locator('.choices button').nth(2).click();
  await frame.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(frame.locator('.choices button').nth(2)).toHaveAttribute('aria-pressed', 'true');
  await frame.locator('.choices button').nth(1).click();
  for (let step = 2; step < 6; step++) await frame.locator('.choices button').first().click();
  await frame.getByRole('button', { name: /^4 of 5/ }).click();
  await frame.getByRole('button', { name: 'See my action plan' }).click();
  await expect(frame.getByRole('heading', { name: 'Your next 30 days' })).toBeVisible();
  await expect(frame.getByRole('main')).toHaveAttribute('aria-busy', 'false');
  await expect(frame.getByRole('alert')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-context-requests', '1');
  await expect(page.locator('body')).toHaveAttribute('data-data-calls', '2');
  await page.getByRole('button', { name: 'Acknowledge context' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-context-requests', '2');
  const context = resultContextSchema.parse(
    JSON.parse((await page.locator('body').getAttribute('data-context')) ?? '{}'),
  );
  expect(context.assessment.answers).toEqual({
    use: '1',
    prompting: '1',
    checking: '0',
    safety: '0',
    access: '0',
    improvement: '0',
  });
  expect(context.assessment.confidenceAfter).toBe(4);
  expect(context.result.actions).toHaveLength(3);
});
