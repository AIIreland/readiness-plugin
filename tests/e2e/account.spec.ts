import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { saved } from '../fixtures';

for (const theme of ['light', 'dark'] as const) {
  test(`MCP account screens share accessible ${theme} styling`, async ({ page }, testInfo) => {
    const record = saved();
    const history = {
      screen: 'history',
      assessments: [
        {
          id: record.id,
          createdAt: record.createdAt,
          track: 'personal',
          stage: 'Building',
          rubricVersion: record.assessment.rubricVersion,
        },
      ],
    };
    const receipts = ['saved', 'assessment_deleted', 'account_deleted'].map((action) => ({
      view: { screen: 'receipt', action },
    }));
    const encode = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');
    await page.emulateMedia({ colorScheme: theme });
    await page.route('**/account-host', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Account test host</title><body><button id="next">Next receipt</button><iframe title="AI Ireland" src="/preview" style="width:100%;height:1100px;border:0"></iframe><script>
        const receipts=${encode(receipts)}; let index=0;
        const frame=document.querySelector('iframe');
        function show(value) { frame.contentWindow.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:value}},'*'); }
        document.querySelector('#next').addEventListener('click',()=>show(receipts[index++]));
        addEventListener('message',event=>{
          if(event.source!==frame.contentWindow) return;
          const m=event.data;
          let result={};
          if(m.method==='ui/initialize') result={protocolVersion:m.params.protocolVersion,hostInfo:{name:'Account test host',version:'1'},hostCapabilities:{serverTools:{}},hostContext:{theme:'${theme}',displayMode:'inline',availableDisplayModes:['inline','fullscreen']}};
          else if(m.method==='ui/notifications/initialized') { show(${encode({ view: history })}); return; }
          else if(m.method==='tools/call') result={content:[],structuredContent:m.params.name==='get_saved_assessment'?${encode(record)}:${encode({ assessments: history.assessments })}};
          else if(m.method==='ui/request-display-mode') { document.body.dataset.mode=m.params.mode; result={mode:m.params.mode}; }
          if(m.id!==undefined) event.source.postMessage({jsonrpc:'2.0',id:m.id,result},'*');
        });
      </script></body></html>`,
      }),
    );
    await page.goto('/account-host');
    const frame = page.frameLocator('iframe');
    await expect(frame.getByRole('heading', { name: 'Your saved assessments' })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await frame.getByRole('button', { name: /Personal assessment · Building/ }).click();
    await expect(frame.getByRole('heading', { name: 'Building', exact: true })).toBeVisible();
    await expect(frame.getByText('Full saved answers')).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('saved-summary.png') });
    await frame.getByRole('button', { name: 'View complete plan' }).click();
    await expect(page.locator('body')).not.toHaveAttribute('data-mode');
    await expect(frame.getByText('Full saved answers')).toBeVisible();
    await frame.getByRole('button', { name: 'Show less' }).click();
    await expect(page.locator('body')).not.toHaveAttribute('data-mode');
    await expect(frame.getByText('Full saved answers')).toHaveCount(0);
    await frame.getByRole('button', { name: 'My saved assessments' }).click();
    await expect(frame.getByRole('heading', { name: 'Your saved assessments' })).toBeVisible();
    for (const title of [
      'Assessment saved',
      'Assessment deleted',
      'AI Ireland account data deleted',
    ]) {
      await page.getByRole('button', { name: 'Next receipt' }).click();
      await expect(frame.getByRole('heading', { name: title, exact: true })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
    await frame.getByRole('button', { name: 'Start an assessment' }).click();
    await expect(
      frame.getByRole('heading', { name: 'Where would you like to start?' }),
    ).toBeVisible();
  });
}
