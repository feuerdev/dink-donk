import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, type Page } from 'playwright';

const fonts = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Fredoka:wght@600&display=block">';
const dist = resolve('dist');
mkdirSync('store', { recursive: true });

const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  viewport: { width: 1280, height: 800 },
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
});
await context.route('http://store.local/**', route =>
  route.fulfill({ body: readFileSync(`tools/store/${new URL(route.request().url()).pathname.slice(1)}`), contentType: 'text/html' }),
);
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const extensionId = new URL(worker.url()).host;
await worker.evaluate(() => chrome.storage.local.set({ consented: true }));

async function turnOn(page: Page) {
  const cdp = await context.browser()!.newBrowserCDPSession();
  const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] } as never);
  const tab = targetInfos.find(target => target.url === page.url())!;
  await cdp.send('Extensions.triggerAction' as never, { id: extensionId, targetId: tab.targetId } as never);
  await cdp.detach();
  await page.waitForFunction(() => document.querySelector('dink-donk') !== null);
}

async function pointAt(page: Page, selector: string, offset: { x: number; y: number }) {
  const box = (await page.locator(selector).boundingBox())!;
  const x = box.x + box.width * offset.x;
  const y = box.y + box.height * offset.y;
  await page.mouse.move(x - 120, y + 80);
  await page.mouse.move(x, y, { steps: 12 });
  await page.waitForTimeout(1500);
}

const page = await context.newPage();

await page.goto('http://store.local/chart.html');
await page.evaluate(() => document.fonts.ready);
await turnOn(page);
await pointAt(page, '#target', { x: 0.5, y: 0.04 });
await page.screenshot({ path: 'store/screenshot-1-point.png' });

await page.goto('http://store.local/doc.html');
await page.evaluate(() => document.fonts.ready);
await turnOn(page);
await pointAt(page, '#tap', { x: 0.5, y: 0.5 });
await page.mouse.down();
await page.waitForTimeout(120);
await page.screenshot({ path: 'store/screenshot-2-tap.png' });
await page.mouse.up();

const options = await context.newPage();
await options.goto(`chrome-extension://${extensionId}/options.html`);
await options.waitForFunction(() => (document.getElementById('hold-key') as HTMLSelectElement).value !== '');
await options.evaluate(() => {
  document.body.style.zoom = '2.5';
});
const controls = await options.evaluate(() => {
  const boxes = [...document.querySelectorAll('label, .note')].map(label => {
    const range = document.createRange();
    range.selectNodeContents(label);
    return range.getBoundingClientRect();
  });
  return { right: Math.max(...boxes.map(box => box.right)), bottom: Math.max(...boxes.map(box => box.bottom)) };
});
const settings = (await options.screenshot({ clip: { x: 0, y: 0, width: Math.ceil(controls.right + 40), height: Math.ceil(controls.bottom + 40) } })).toString('base64');
await options.close();

const composition = await context.newPage();
await composition.setContent(`<!doctype html>${fonts}
<style>
  html, body { margin: 0; height: 100%; }
  body { font-family: Inter, sans-serif; background: #f6f7fb; color: #1d1d21; display: grid; place-content: center; justify-items: center; gap: 36px; }
  h1 { margin: 0; font-size: 40px; }
  p { margin: -20px 0 0; font-size: 20px; color: #6b7380; }
  img { border-radius: 16px; background: #fff; box-shadow: 0 20px 60px rgba(29, 29, 33, 0.12); }
</style>
<h1>Hold Space to click through</h1>
<p>While the hand is on, a click only taps. Pick another key in the options.</p>
<img src="data:image/png;base64,${settings}">`);
await composition.evaluate(() => document.fonts.ready);
await composition.screenshot({ path: 'store/screenshot-3-options.png' });

const glove = readFileSync('assets/glove.png').toString('base64');
await composition.setViewportSize({ width: 440, height: 280 });
await composition.setContent(`<!doctype html>${fonts}
<style>
  html, body { margin: 0; width: 440px; height: 280px; overflow: hidden; }
  body { background: linear-gradient(135deg, #8754f2, #5b2fd1); color: #fff; font-family: Inter, sans-serif; position: relative; }
  img { position: absolute; left: 34px; top: 46px; height: 210px; transform: rotate(-14deg); filter: drop-shadow(10px 16px 14px rgba(0, 0, 0, 0.3)); }
  .stick { position: absolute; left: 117px; top: 236px; width: 24px; height: 90px; background: linear-gradient(90deg, #000, #3a3a3e 55%, #000); border-radius: 12px; transform: rotate(-14deg); transform-origin: 50% 0; }
  h1 { position: absolute; left: 200px; top: 82px; margin: 0; font-family: Fredoka, sans-serif; font-size: 46px; line-height: 1; }
  p { position: absolute; left: 202px; top: 142px; margin: 0; width: 200px; font-size: 17px; line-height: 1.35; opacity: 0.92; }
</style>
<div class="stick"></div>
<img src="data:image/png;base64,${glove}">
<h1>Dink Donk</h1>
<p>Point at things in the tab you share.</p>`);
await composition.evaluate(() => document.fonts.ready);
await composition.screenshot({ path: 'store/promo-small.png' });

await context.close();
