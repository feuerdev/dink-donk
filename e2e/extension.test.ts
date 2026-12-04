import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, type BrowserContext, type Page, type Worker } from 'playwright';

const fixture = `<!doctype html>
<style>html, body { margin: 0; height: 100%; background: rgb(0, 160, 0); } button { position: absolute; left: 600px; top: 400px; width: 120px; height: 40px; }</style>
<button id="target">Click me</button>
<button id="capture" style="left: 10px; top: 10px">Capture</button>
<input id="field" style="position: absolute; left: 600px; top: 600px">
<dialog id="modal"><button id="inside">Inside</button></dialog>
<dialog id="second"><button id="second-inside">Second</button></dialog>
<script>
  window.clicks = { button: 0, document: 0, shift: false };
  window.spaces = 0;
  window.captured = 0;
  window.insideClicks = 0;
  document.addEventListener('pointerdown', () => window.captured++, true);
  document.getElementById('inside').addEventListener('click', () => window.insideClicks++);
  document.getElementById('second-inside').addEventListener('click', () => window.insideClicks++);
  document.getElementById('target').addEventListener('click', event => { window.clicks.button++; window.clicks.shift = event.shiftKey; });
  document.addEventListener('keydown', event => { if (event.code === 'Space') window.spaces++; });
  document.addEventListener('click', () => window.clicks.document++);
  document.getElementById('capture').addEventListener('click', async event => {
    event.stopPropagation();
    window.stream = await navigator.mediaDevices.getDisplayMedia({ video: true, preferCurrentTab: true });
  });
</script>`;

let server: Server;
let context: BrowserContext;
let worker: Worker;
let page: Page;
let url: string;

before(async () => {
  server = createServer((_, response) => response.end(fixture)).listen(0, '127.0.0.1');
  await new Promise(done => server.once('listening', done));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  const dist = resolve('dist');
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    viewport: { width: 1280, height: 800 },
    args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, '--auto-accept-this-tab-capture'],
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  page = await context.newPage();
  await page.goto(url);
});

after(async () => {
  await context?.close();
  server?.close();
});

async function clickToolbarIcon() {
  const cdp = await context.browser()!.newBrowserCDPSession();
  const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] } as never);
  const tab = targetInfos.find(target => target.url === page.url());
  await cdp.send('Extensions.triggerAction' as never, { id: new URL(worker.url()).host, targetId: tab!.targetId } as never);
  await cdp.detach();
}

function badge() {
  return worker.evaluate(async url => {
    const [tab] = await chrome.tabs.query({ url });
    return chrome.action.getBadgeText({ tabId: tab.id });
  }, page.url());
}

async function expectBadge(text: string) {
  const deadline = Date.now() + 2000;
  let actual = await badge();
  while (actual !== text && Date.now() < deadline) {
    await page.waitForTimeout(25);
    actual = await badge();
  }
  assert.equal(actual, text);
}

function overlayShown() {
  return page.evaluate(() => document.querySelector('dink-donk') !== null);
}

function clicks() {
  return page.evaluate(() => (window as unknown as { clicks: { button: number; document: number; shift: boolean } }).clicks);
}

async function grabFrame() {
  return page.evaluate(async () => {
    const stream = (window as unknown as { stream: MediaStream }).stream;
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    await video.play();
    await new Promise(done => setTimeout(done, 300));
    const canvas = new OffscreenCanvas(video.videoWidth, video.videoHeight);
    const context = canvas.getContext('2d')!;
    context.drawImage(video, 0, 0);
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    let box = { left: width, top: height, right: -1, bottom: -1 };
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const background = data[i] < 40 && data[i + 1] > 120 && data[i + 1] < 200 && data[i + 2] < 40;
        const button = x >= 595 && x <= 725 && y >= 395 && y <= 445;
        const captureButton = x < 140 && y < 60;
        if (!background && !button && !captureButton) {
          box = { left: Math.min(box.left, x), top: Math.min(box.top, y), right: Math.max(box.right, x), bottom: Math.max(box.bottom, y) };
        }
      }
    }
    const blob = await canvas.convertToBlob({ type: 'image/png' });
    const png = Array.from(new Uint8Array(await blob.arrayBuffer()));
    return { box, width, height, png };
  });
}

test('the first click asks for consent, and agreeing turns the hand on in the original tab', async () => {
  const opened = context.waitForEvent('page');
  await clickToolbarIcon();
  const welcome = await opened;
  await welcome.waitForLoadState();
  assert.equal(await overlayShown(), false);
  const closed = welcome.waitForEvent('close');
  await welcome.click('#agree');
  await closed;
  await page.waitForFunction(() => document.querySelector('dink-donk') !== null);
  await expectBadge('ON');
  await page.keyboard.press('Escape');
  await expectBadge('');
});

test('the toolbar icon turns the hand on and the badge says ON', async () => {
  await page.click('#capture');
  await page.waitForFunction(() => 'stream' in window);
  await clickToolbarIcon();
  await page.waitForFunction(() => document.querySelector('dink-donk') !== null);
  assert.equal(await badge(), 'ON');
});

test('the shared tab shows the hand with its fingertip at the cursor', async () => {
  await page.mouse.move(300, 300);
  await page.mouse.move(400, 300, { steps: 5 });
  await page.waitForTimeout(1500);
  const frame = await grabFrame();
  mkdirSync('out', { recursive: true });
  writeFileSync('out/tab-capture.png', Buffer.from(frame.png));
  const scaleX = frame.width / 1280;
  const scaleY = frame.height / 800;
  assert.ok(Math.abs(frame.box.top / scaleY - 300) < 8, `top of the hand at ${frame.box.top / scaleY}, cursor at 300`);
  assert.ok(frame.box.left / scaleX < 400 && frame.box.right / scaleX > 400, `hand spans ${frame.box.left / scaleX}..${frame.box.right / scaleX}`);
  assert.ok(frame.box.bottom / scaleY > 790, 'the stick reaches the bottom edge');
});

test('a click only taps: neither the button nor the page receives it', async () => {
  await page.evaluate(() => { (window as unknown as { captured: number }).captured = 0; });
  await page.mouse.click(660, 420);
  await page.mouse.dblclick(660, 420);
  await page.mouse.click(660, 420, { button: 'right' });
  assert.deepEqual(await clicks(), { button: 0, document: 0, shift: false });
  assert.equal(await page.evaluate(() => (window as unknown as { captured: number }).captured), 0);
});

test('Esc turns the hand off, clears the badge and clicks reach the page again', async () => {
  await page.keyboard.press('Escape');
  assert.equal(await overlayShown(), false);
  await page.waitForFunction(() => true);
  assert.equal(await badge(), '');
  await page.mouse.click(660, 420);
  assert.equal((await clicks()).button, 1);
});

test('the toolbar icon toggles the hand on and off', async () => {
  await clickToolbarIcon();
  await page.waitForFunction(() => document.querySelector('dink-donk') !== null);
  await clickToolbarIcon();
  await page.waitForFunction(() => document.querySelector('dink-donk') === null);
  assert.equal(await badge(), '');
});

test('reloading the page turns the hand off and clears the badge', async () => {
  await clickToolbarIcon();
  await page.waitForFunction(() => document.querySelector('dink-donk') !== null);
  assert.equal(await badge(), 'ON');
  await page.reload();
  assert.equal(await overlayShown(), false);
  await page.waitForTimeout(200);
  assert.equal(await badge(), '');
});

test('a fresh install has Space as the hold key on the options page', async () => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${new URL(worker.url()).host}/options.html`);
  assert.deepEqual(await worker.evaluate(() => chrome.storage.sync.get('holdKey')), {});
  await options.waitForFunction(() => (document.getElementById('hold-key') as HTMLSelectElement).value === 'Space');
  await options.close();
});

test('the options page turns the tap sound off and on', async () => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${new URL(worker.url()).host}/options.html`);
  const sound = options.locator('#sound');
  await options.waitForFunction(() => (document.getElementById('sound') as HTMLInputElement).checked);
  await sound.uncheck();
  assert.deepEqual(await worker.evaluate(() => chrome.storage.sync.get('sound')), { sound: false });
  await sound.check();
  assert.deepEqual(await worker.evaluate(() => chrome.storage.sync.get('sound')), { sound: true });
  await options.close();
});

async function turnOn() {
  await clickToolbarIcon();
  await page.waitForFunction(() => document.querySelector('dink-donk') !== null);
}

async function setHoldKey(key: string) {
  await worker.evaluate(key => chrome.storage.sync.set({ holdKey: key }), key);
  await page.waitForTimeout(300);
}

test('Space is the hold key out of the box: clicks pass through without a modifier and Space never reaches the page', async () => {
  await page.reload();
  await turnOn();
  await page.keyboard.down('Space');
  await expectBadge('THRU');
  await page.mouse.click(660, 420);
  await page.keyboard.up('Space');
  assert.deepEqual(await clicks(), { button: 1, document: 1, shift: false });
  assert.equal(await page.evaluate(() => (window as unknown as { spaces: number }).spaces), 0);
  await expectBadge('ON');
});

test('with Space as the hold key, Space still types in a text field', async () => {
  await page.focus('#field');
  await page.keyboard.type('a b');
  assert.equal(await page.inputValue('#field'), 'a b');
  await expectBadge('ON');
  await page.keyboard.press('Escape');
});

test('with Shift as the hold key, holding Shift lets clicks through and the badge says THRU', async () => {
  await setHoldKey('Shift');
  await page.reload();
  await turnOn();
  await page.keyboard.down('Shift');
  await page.mouse.move(660, 420);
  await expectBadge('THRU');
  await page.mouse.click(660, 420);
  assert.equal((await clicks()).button, 1);
  await page.keyboard.up('Shift');
  await page.mouse.move(661, 421);
  await expectBadge('ON');
  await page.mouse.click(660, 420);
  assert.equal((await clicks()).button, 1);
});

test('losing window focus drops back to tap mode', async () => {
  await page.keyboard.down('Shift');
  await expectBadge('THRU');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expectBadge('ON');
  await page.keyboard.up('Shift');
  await page.keyboard.press('Escape');
  await setHoldKey('Space');
});

test('the options page saves the hold key', async () => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${new URL(worker.url()).host}/options.html`);
  await options.waitForFunction(() => (document.getElementById('hold-key') as HTMLSelectElement).value === 'Space');
  await options.selectOption('#hold-key', 'Alt');
  assert.deepEqual(await worker.evaluate(() => chrome.storage.sync.get('holdKey')), { holdKey: 'Alt' });
  await options.selectOption('#hold-key', 'Space');
  await options.close();
});

test('releasing Space after clicking into a text field drops back to tap mode', async () => {
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await turnOn();
  await page.keyboard.down('Space');
  await expectBadge('THRU');
  await page.mouse.click(620, 610);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'field');
  await page.keyboard.up('Space');
  await expectBadge('ON');
  await page.keyboard.press('Escape');
});

test('the hand stays on top of a modal dialog and taps never reach it', async () => {
  await page.reload();
  await turnOn();
  await page.evaluate(() => (document.getElementById('modal') as HTMLDialogElement).showModal());
  const box = (await page.locator('#inside').boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.click(x, y);
  assert.equal(await page.evaluate(() => (window as unknown as { insideClicks: number }).insideClicks), 0);
  assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.localName, [x, y]), 'dink-donk');
  await page.evaluate(() => (document.getElementById('modal') as HTMLDialogElement).close());
  assert.equal(await page.evaluate(() => document.elementFromPoint(660, 420)?.localName), 'dink-donk');
  await page.keyboard.press('Escape');
});

test('the hand rises again after a tap', async () => {
  await page.reload();
  await turnOn();
  await page.mouse.move(500, 300);
  await page.waitForTimeout(1500);
  const region = { x: 300, y: 250, width: 500, height: 550 };
  const rest = await page.screenshot({ clip: region });
  await page.mouse.down();
  await page.waitForTimeout(300);
  const pressed = await page.screenshot({ clip: region });
  await page.mouse.up();
  await page.waitForTimeout(1000);
  const after = await page.screenshot({ clip: region });
  assert.ok(!pressed.equals(rest), 'the hand did not dip on the tap');
  assert.ok(after.equals(rest), 'the hand did not return to its rest position');
  await page.keyboard.press('Escape');
});

test('with two modals open, the hand sits in the one opened last', async () => {
  await page.reload();
  await turnOn();
  await page.evaluate(() => {
    (document.getElementById('second') as HTMLDialogElement).showModal();
    (document.getElementById('modal') as HTMLDialogElement).showModal();
  });
  const box = (await page.locator('#inside').boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  assert.equal(await page.evaluate(() => (window as unknown as { insideClicks: number }).insideClicks), 0);
  await page.keyboard.press('Escape');
});
