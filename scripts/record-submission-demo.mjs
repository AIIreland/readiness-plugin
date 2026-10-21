import { URL } from 'node:url';
import { Buffer } from 'node:buffer';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { randomBytes } from 'node:crypto';
import { chromium, expect } from '@playwright/test';
import { z } from 'zod';
const { values } = parseArgs({
  options: {
    origin: { type: 'string' },
    output: { type: 'string', default: 'dist/submission/demo' },
  },
});
const origin = new URL(values.origin ?? 'http://127.0.0.1:18788');
if (
  !['http://127.0.0.1:18788', 'https://ai-ireland-staging.stevenkearney.workers.dev'].includes(
    origin.origin,
  ) ||
  origin.pathname !== '/' ||
  origin.search ||
  origin.hash ||
  origin.username ||
  origin.password
)
  throw new Error('Record only against the named local or staging AI Ireland test environment.');
const output = resolve(values.output);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 960 },
  colorScheme: 'light',
  recordVideo: { dir: output, size: { width: 1280, height: 960 } },
});
const recoveryKey = randomBytes(32).toString('hex');
const chapters = [];
const started = Date.now();
let cleanupConfirmed = false;
const page = await context.newPage();
const video = page.video();
function chapter(name) {
  chapters.push({ name, seconds: Number(((Date.now() - started) / 1000).toFixed(1)) });
}
// These pauses pace the recording. Assertions, rather than timing, verify the app.
async function pause(milliseconds = 1300) {
  await page.waitForTimeout(milliseconds);
}
async function click(name) {
  await page.getByRole('button', { name, exact: true }).click();
  await pause();
}
async function caption() {
  await page.addStyleTag({
    content:
      'body{padding-top:42px}body::before{content:"AI Ireland · staging browser demo · synthetic data · not a ChatGPT/iOS recording";position:fixed;top:0;left:0;right:0;z-index:9999;background:#143d31;color:white;font:14px system-ui;padding:10px 18px}textarea[readonly]{color:transparent;text-shadow:0 0 7px #555}',
  });
}
try {
  await context.addInitScript(
    ({ key }) => {
      globalThis.localStorage.setItem('ai-ireland-guest-key', key);
    },
    { key: recoveryKey },
  );
  await page.goto(`${origin.origin}/preview`);
  await caption();
  await expect(page.getByRole('heading', { name: 'Where would you like to start?' })).toBeVisible();
  chapter('Welcome and complete guest access');
  await pause(2500);
  await click('Assess myself');
  await page.getByRole('button', { name: /^2 of 5/ }).click();
  await pause();
  chapter('Personal assessment with explicit answers');
  for (const answer of [
    'I have tried a few things',
    'I include context and refine the answer',
    'I check important claims against reliable sources',
    'I check permissions and tool settings before sharing',
    'I have an appropriate tool and know the rules',
    'I compare quality and effort on a regular task',
  ])
    await click(answer);
  await page.getByRole('button', { name: /^4 of 5/ }).click();
  await page.getByLabel('Your task (optional)').fill('Summarising a public research article');
  await expect(page.getByText(/Finishing saves your full answers/)).toBeVisible();
  chapter('Visible save disclosure and plan');
  await pause(2000);
  await click('See my action plan');
  await expect(page.getByRole('status')).toContainText('have been saved');
  await expect(page.getByRole('heading', { name: 'Building', exact: true })).toBeVisible();
  await pause(3500);
  await page.getByRole('heading', { name: 'Your next 30 days' }).scrollIntoViewIfNeeded();
  await pause(2500);
  chapter('Company assessment and insufficient evidence');
  await click('Choose another assessment');
  await click('Assess my company');
  await click('Skip confidence question');
  for (let index = 0; index < 6; index++) await click("I'm not sure");
  await click('Skip confidence question');
  await click('See my action plan');
  await expect(page.getByText('Based on one person’s answers.')).toBeVisible();
  await pause(2500);
  chapter('Recovery after reload and GDPR answers');
  await page.reload();
  await caption();
  await click('Privacy & my data');
  await page.getByText('What rights do I have under GDPR?', { exact: true }).click();
  await pause(3000);
  await page.getByText('Guest results & recovery', { exact: true }).click();
  await click('Export guest results and recovery key');
  const backup = z
    .object({ assessments: z.array(z.unknown()) })
    .parse(JSON.parse(await page.getByLabel('Guest results backup').inputValue()));
  if (backup.assessments.length !== 2)
    throw new Error('The synthetic guest export did not contain both completed results.');
  chapter('Guest export: recovery key redacted in this recording');
  await pause(2000);
  await page.getByLabel('Type delete to delete guest results').fill('DELETE');
  await expect(
    page.getByRole('button', { name: 'Delete guest results permanently' }),
  ).toBeDisabled();
  chapter('Typed confirmation and permanent guest erasure');
  await pause();
  await page.getByLabel('Type delete to delete guest results').fill('delete');
  await pause();
  await click('Delete guest results permanently');
  await expect(page.getByRole('status')).toContainText('Guest results deleted');
  await pause(2500);
  const erased = await context.request.post(`${origin.origin}/guest/export`, {
    headers: { Origin: origin.origin, 'X-AI-Ireland-Guest-Key': recoveryKey },
    data: {},
  });
  const after = z.object({ assessments: z.array(z.unknown()) }).parse(await erased.json());
  if (after.assessments.length !== 0) throw new Error('Synthetic guest erasure was not confirmed.');
  cleanupConfirmed = true;
  const icon = await readFile('plugin/assets/icon.svg', 'utf8');
  const preview = await context.newPage();
  await preview.setContent(
    `<html lang="en"><title>AI Ireland listing icon</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#e8efe9"><img width="256" height="256" alt="AI Ireland listing icon" src="data:image/svg+xml;base64,${Buffer.from(icon).toString('base64')}"></body></html>`,
  );
  await expect(preview.getByRole('img')).toBeVisible();
  await preview.screenshot({ path: `${output}/listing-icon.png` });
  await preview.close();
} finally {
  if (!cleanupConfirmed) {
    const cleanup = await context.request.post(`${origin.origin}/guest/delete`, {
      headers: { Origin: origin.origin, 'X-AI-Ireland-Guest-Key': recoveryKey },
      data: { confirmation: 'delete' },
    });
    if (!cleanup.ok()) process.exitCode = 1;
  }
  await context.close();
  await browser.close();
}
if (video === null) throw new Error('The browser did not create a recording.');
const path = await video.path();
await writeFile(
  `${output}/recording.json`,
  JSON.stringify(
    {
      recordedAt: new Date().toISOString(),
      origin: origin.origin,
      video: path,
      chapters,
      syntheticData: true,
      cleanupConfirmed,
      scope:
        'Standalone Chromium staging/local demonstration. Not native ChatGPT/iOS evidence, production OAuth validation, or the complete required reviewer walkthrough.',
      missing: [
        'production account sign-in/link/export/deletion',
        'actual ChatGPT/Codex and native iOS verification',
        'reviewer-accessible hosting URL',
      ],
      recoveryKeyVisible: false,
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify({
    recording: path,
    cleanupConfirmed,
    chapters: chapters.length,
    completeReviewerWalkthrough: false,
  }),
);
