import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { questionnaire } from '@ai-ireland/domain';
import { personalizationSchema, RUBRIC_VERSION } from '@ai-ireland/contracts';

for (const theme of ['light', 'dark'] as const) {
  test(`confirmed context is accessible, escaped and removable in the ${theme} embedded assessment`, async ({
    page,
  }, testInfo) => {
    const context = personalizationSchema.parse({
      confirmed: true,
      role: 'Team lead',
      industry: '<script>window.contextInjected=true</script>',
      companySize: '11–50',
      tools: ['ChatGPT', 'Copilot'],
      workflow: 'analysis',
      explanationStyle: 'practical',
      goal: 'Improve public weekly reporting',
    });
    const view = {
      assessment: {
        rubricVersion: RUBRIC_VERSION,
        track: 'personal',
        answers: { use: '2', prompting: '1' },
        context,
      },
      questionnaire: questionnaire('personal', context),
      result: null,
    };
    const payload = JSON.stringify({ view }).replaceAll('<', '\\u003c');
    await page.emulateMedia({ colorScheme: theme });
    await page.route('**/context-host', (route) =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Context test host</title><body><iframe title="AI Ireland" src="/preview" style="width:100%;height:1800px;border:0"></iframe><script>
      const frame=document.querySelector('iframe');
      addEventListener('message',async event=>{
        if(event.source!==frame.contentWindow) return;
        const m=event.data; let result={};
        if(m.method==='ui/initialize') result={protocolVersion:m.params.protocolVersion,hostInfo:{name:'Context host',version:'1'},hostCapabilities:{serverTools:{},updateModelContext:{}},hostContext:{theme:'${theme}',displayMode:'inline',availableDisplayModes:['inline','fullscreen']}};
        else if(m.method==='ui/notifications/initialized') { frame.contentWindow.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:${payload}}},'*'); return; }
        else if(m.method==='ui/request-display-mode') result={mode:m.params.mode};
        else if(m.method==='tools/call') {document.body.dataset.called=m.params.name; const response=await fetch('/public/tools/'+m.params.name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(m.params.arguments)});result={content:[],structuredContent:await response.json()};}
        if(m.id!==undefined) event.source.postMessage({jsonrpc:'2.0',id:m.id,result},'*');
      });
    </script></body></html>`,
      }),
    );
    await page.goto('/context-host');
    const frame = page.frameLocator('iframe');
    await expect(
      frame.getByRole('heading', { name: 'How do you check AI-generated analyses?' }),
    ).toBeVisible();
    await expect(frame.getByText('Question 3 of 6')).toBeVisible();
    await frame.getByText('Personalised for you', { exact: true }).click();
    await expect(frame.getByText(context.industry ?? '', { exact: true })).toBeVisible();
    const injected = await page.locator('iframe').evaluate((element) => {
      if (!(element instanceof HTMLIFrameElement)) throw new Error('Missing app frame');
      const flag: unknown = Reflect.get(element.contentWindow ?? {}, 'contextInjected');
      return flag === true;
    });
    expect(injected).toBe(false);
    await frame.getByLabel('Need a hint?', { exact: true }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`context-${theme}.png`), fullPage: true });
    await frame.getByRole('button', { name: 'Use general questions' }).click();
    await expect(
      frame.getByRole('heading', { name: 'How do you check an AI answer?' }),
    ).toBeVisible();
    await expect(frame.getByText('Question 3 of 6')).toBeVisible();
    await expect(frame.getByText('Personalised for you', { exact: true })).toHaveCount(0);
    await expect(page.locator('body')).toHaveAttribute('data-called', 'get_assessment');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
