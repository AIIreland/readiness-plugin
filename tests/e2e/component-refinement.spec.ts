import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { AppView, Preferences } from '@ai-ireland/contracts';
import { DEFAULT_PREFERENCES } from '@ai-ireland/contracts';
import { questionnaire } from '@ai-ireland/domain';
import { saved } from '../fixtures';

async function host(page: Page, view: AppView, preferences: Preferences = DEFAULT_PREFERENCES) {
  const record = saved();
  const privacy = {
    screen: 'privacy',
    accountUrl: 'https://ai.example.com/account',
    privacyUrl: 'https://ai.example.com/privacy',
    supportUrl: 'https://ai.example.com/support',
  };
  const encode = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');
  await page.route('**/refinement-host', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Component review test host</title><style>body{margin:0}iframe{width:100%;height:1200px;border:0}</style><body><iframe title="AI Ireland" src="/preview"></iframe><script>
    const frame=document.querySelector('iframe');let saves=0,messages=0;
    const preferences=${encode(preferences)};
    addEventListener('message',async event=>{
      if(event.source!==frame.contentWindow)return;
      const m=event.data;let result={};
      if(m.method==='ui/notifications/size-changed'){frame.style.height=String(Math.ceil(m.params.height))+'px';return;}
      if(m.method==='ui/initialize')result={protocolVersion:m.params.protocolVersion,hostInfo:{name:'Component review host',version:'1'},hostCapabilities:{serverTools:{},updateModelContext:{}},hostContext:{theme:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light',displayMode:'inline'}};
      else if(m.method==='ui/notifications/initialized'){frame.contentWindow.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:{view:${encode(view)}},_meta:{'ai-ireland/preferences':preferences}}},'*');return;}
      else if(m.method==='ui/request-display-mode'){document.body.dataset.mode=m.params.mode;result={mode:m.params.mode};}
      else if(m.method==='ui/message'){document.body.dataset.messages=String(++messages);return event.source.postMessage({jsonrpc:'2.0',id:m.id,result:{}},'*');}
      else if(m.method==='tools/call'){
        const name=m.params.name;
        if(name==='get_assessment')result={structuredContent:m.params.arguments.track==='company'?${encode(questionnaire('company'))}:${encode(questionnaire('personal'))},_meta:{'ai-ireland/preferences':preferences}};
        else if(name==='get_privacy_information')result={structuredContent:{view:${encode(privacy)},answers:[],sources:[]}};
        else if(name==='get_saved_assessment')result={structuredContent:${encode(record)}};
        else if(name==='save_assessment'){document.body.dataset.saves=String(++saves);result={isError:true,_meta:{'mcp/www_authenticate':['Bearer scope="assessments:write"']}};}
        else if(name==='evaluate_assessment'){const response=await fetch('/public/tools/evaluate_assessment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(m.params.arguments)});result={structuredContent:await response.json()};}
      }
      if(m.id!==undefined)event.source.postMessage({jsonrpc:'2.0',id:m.id,result},'*');
    });</script></body></html>`,
    }),
  );
  await page.goto('/refinement-host');
  return page.frameLocator('iframe');
}

for (const theme of ['light', 'dark'] as const) {
  test(`inline plans retain focus, use shallow disclosures and return from privacy in ${theme}`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    const frame = await host(page, { screen: 'saved', record: saved() });
    const toggle = frame.locator('.plan-heading button');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const controls = await toggle.getAttribute('aria-controls');
    await toggle.focus();
    await toggle.press('Enter');
    await expect(toggle).toHaveText('Show less');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAttribute('aria-controls', controls ?? '');
    await expect(frame.locator('.plan-action[open]')).toHaveCount(1);
    await frame.locator('.plan-action summary').nth(1).click();
    await expect(frame.locator('.plan-action[open]')).toHaveCount(1);
    await expect(frame.locator('.plan-action').nth(1)).toHaveAttribute('open', '');
    await expect(frame.locator('.plan-action details')).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`plan-${theme}.png`), fullPage: true });
    await frame.getByRole('button', { name: 'Privacy & my data', exact: true }).click();
    await expect(
      frame.getByRole('heading', { name: 'Privacy & my data', exact: true }),
    ).toBeFocused();
    await expect(frame.getByRole('button', { name: 'Download all my data' })).toHaveCount(0);
    await expect(frame.getByRole('link', { name: /Download in browser/ })).toBeVisible();
    await expect(frame.getByRole('link', { name: 'EU GDPR: Articles 15–21' })).not.toBeVisible();
    await frame.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(frame.getByText(/Personal assessment · Saved/)).toBeVisible();
    await expect(toggle).toHaveText('Show less');
    await toggle.focus();
    await toggle.press('Enter');
    await expect(toggle).toHaveText('View complete plan');
    await expect(toggle).toBeFocused();
    await expect(page.locator('body')).not.toHaveAttribute('data-mode');
  });
}

test('illustrated preferences skip both confidence steps while keeping both tracks and draft recovery', async ({
  page,
}) => {
  const frame = await host(
    page,
    { screen: 'welcome' },
    { preferredTrack: 'company', includeConfidence: false },
  );
  await expect(frame.getByRole('img', { name: 'AI Ireland', exact: true })).toHaveCount(0);
  await expect(frame.locator('.track-grid button').first()).toHaveAccessibleName(
    'Assess my company Preferred',
  );
  await frame.getByRole('button', { name: 'Assess myself', exact: true }).click();
  for (let i = 0; i < 6; i++) {
    await expect(frame.getByText(`Question ${String(i + 1)} of 6`, { exact: true })).toBeVisible();
    await frame.locator('.choices button').nth(2).click();
  }
  await expect(frame.getByRole('button', { name: 'See my action plan' })).toBeVisible();
  await expect(frame.getByRole('button', { name: 'Skip confidence question' })).toHaveCount(0);
  await frame.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(frame.getByText('Question 6 of 6', { exact: true })).toBeVisible();
  await expect(frame.locator('.choices button').nth(2)).toHaveAttribute('aria-pressed', 'true');
  await frame.locator('.choices button').nth(2).click();
  await frame.getByRole('button', { name: 'See my action plan' }).click();
  await expect(frame.getByRole('heading', { name: 'Building', exact: true })).toBeVisible();
  await frame.getByRole('button', { name: 'Save full answers and plan' }).click();
  await expect(frame.getByRole('alert')).toContainText('Connect your AI Ireland account');
  await expect(page.locator('body')).toHaveAttribute('data-saves', '1');
  await frame.getByRole('button', { name: 'Connect account in ChatGPT' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-messages', '1');
  await expect(page.locator('body')).toHaveAttribute('data-saves', '1');
  await expect(frame.getByRole('heading', { name: 'Building', exact: true })).toBeVisible();
});
