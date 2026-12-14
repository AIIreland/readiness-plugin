import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { accountData } from '../fixtures';
import { PRIVACY_ANSWERS, PRIVACY_SOURCES } from '@ai-ireland/contracts';

for (const theme of ['light', 'dark'] as const) {
  test(`privacy controls require typed deletion and use private downloads in ${theme}`, async ({
    page,
  }, testInfo) => {
    const privacy = {
      screen: 'privacy',
      accountUrl: 'https://ai.example.com/account',
      privacyUrl: 'https://ai.example.com/privacy',
      supportUrl: 'https://ai.example.com/support',
    };
    const encode = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');
    await page.emulateMedia({ colorScheme: theme });
    await page.route('**/privacy-host', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Privacy test host</title><body><output hidden id="deleted">0</output><output hidden id="downloaded">0</output><iframe title="AI Ireland" src="/preview" style="width:100%;height:2000px;border:0"></iframe><script>
      const frame=document.querySelector('iframe');
      let deleted=0,downloaded=0;
      addEventListener('message',event=>{
        if(event.source!==frame.contentWindow)return;
        const m=event.data; let result={};
        if(m.method==='ui/notifications/size-changed'){frame.style.height=String(Math.ceil(m.params.height))+'px';return;}
        if(m.method==='ui/initialize') result={protocolVersion:m.params.protocolVersion,hostInfo:{name:'Privacy test host',version:'1'},hostCapabilities:{serverTools:{},downloadFile:{},updateModelContext:{}},hostContext:{theme:'${theme}',displayMode:'inline'}};
        else if(m.method==='ui/notifications/initialized') {event.source.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:{view:${encode(privacy)}}}},'*');return;}
        else if(m.method==='tools/call') {
          if(m.params.name==='export_account_data')result={content:[],structuredContent:{filename:'ai-ireland-data.json'},_meta:{'ai-ireland/export':${encode(accountData())}}};
          else if(m.params.name==='get_privacy_information') result={content:[],structuredContent:${encode({ view: privacy, answers: PRIVACY_ANSWERS, sources: PRIVACY_SOURCES })}};
          else if(m.params.name==='delete_account'&&m.params.arguments.confirmation==='delete'){document.querySelector('#deleted').textContent=String(++deleted);result={content:[],structuredContent:{status:'complete'}};}
        } else if(m.method==='ui/download-file') {const data=JSON.parse(m.params.contents[0].resource.text); if(data.identity.email==='owner@example.com')document.querySelector('#downloaded').textContent=String(++downloaded);}
        if(m.id!==undefined)event.source.postMessage({jsonrpc:'2.0',id:m.id,result},'*');
      });
      </script></body></html>`,
      }),
    );
    await page.goto('/privacy-host');
    const frame = page.frameLocator('iframe');
    await expect(frame.getByRole('heading', { name: 'Privacy & my data' })).toBeVisible();
    await frame.getByRole('button', { name: 'Download all my data' }).click();
    await expect(page.locator('#downloaded')).toHaveText('1');
    await frame.getByText('What rights do I have under GDPR?').click();
    await expect(frame.getByText(/GDPR provides rights to access/)).toBeVisible();
    await frame.getByText('Delete my account permanently', { exact: true }).first().click();
    const button = frame.getByRole('button', { name: 'Delete my account permanently' });
    await expect(button).toBeDisabled();
    const input = frame.getByLabel('Type delete to confirm');
    await input.fill('DELETE');
    await expect(button).toBeDisabled();
    await input.fill('delete');
    await expect(button).toBeEnabled();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath('privacy-confirmation.png'),
      fullPage: true,
    });
    await button.click();
    await expect(page.locator('#deleted')).toHaveText('1');
    await expect(
      frame.getByRole('heading', { name: 'AI Ireland account data deleted' }),
    ).toBeVisible();
  });
}
