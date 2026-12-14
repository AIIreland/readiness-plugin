import { expect, test } from '@playwright/test';
import { questionnaire } from '@ai-ireland/domain';

for (const failure of ['internal', 'timeout']) {
  test(`recovers automatically from a first ${failure} handshake and interrupted question read`, async ({
    page,
  }) => {
    await page.route('**/retry-host', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Retry test host</title><body><iframe title="Readiness" src="/preview" style="width:100%;height:1100px;border:0"></iframe><script>
      const frame=document.querySelector('iframe');let initializations=0,reads=0;
      addEventListener('message',event=>{
        if(event.source!==frame.contentWindow)return;
        const m=event.data;let result={};
        const reply=(value)=>event.source.postMessage({jsonrpc:'2.0',id:m.id,...value},'*');
        if(m.method==='ui/initialize') {
          document.body.dataset.initializations=String(++initializations);
          if(initializations===1) {
            if(${JSON.stringify(failure)}==='internal')reply({error:{code:-32603,message:'Temporarily unavailable'}});
            return;
          }
          result={protocolVersion:m.params.protocolVersion,hostInfo:{name:'Retry host',version:'1'},hostCapabilities:{serverTools:{}},hostContext:{theme:'light',displayMode:'inline'}};
        } else if(m.method==='ui/notifications/initialized') {
          event.source.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:{view:{screen:'welcome'}}}},'*');return;
        } else if(m.method==='tools/call' && m.params.name==='get_assessment') {
          document.body.dataset.reads=String(++reads);
          if(reads===1){reply({error:{code:-32603,message:'Temporarily unavailable'}});return;}
          result={structuredContent:${JSON.stringify(questionnaire('personal'))}};
        }
        if(m.id!==undefined)reply({result});
      });
      </script></body></html>`,
      }),
    );
    await page.goto('/retry-host');
    const frame = page.frameLocator('iframe');
    const start = frame.getByRole('button', { name: /Assess myself/ });
    if (failure === 'timeout') await expect(start).toBeDisabled();
    await expect(start).toBeEnabled({ timeout: 12000 });
    await start.click();
    await expect(frame.getByRole('button', { name: 'Skip confidence question' })).toBeVisible();
    await frame.getByRole('button', { name: 'Skip confidence question' }).click();
    await expect(
      frame.getByRole('heading', { name: 'How often do you use generative AI?' }),
    ).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-initializations', '2');
    await expect(page.locator('body')).toHaveAttribute('data-reads', '2');
    await expect(frame.getByRole('alert')).toHaveCount(0);
    await expect(frame.getByRole('main')).toHaveAttribute('aria-busy', 'false');
  });
}
