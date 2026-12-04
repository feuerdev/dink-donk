import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';

const glove = readFileSync('assets/glove.png').toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage();
const icons: Record<string, string> = await page.evaluate(async glove => {
  const image = new Image();
  image.src = `data:image/png;base64,${glove}`;
  await image.decode();
  const top = 12;
  const bottom = 360;
  const out: Record<string, string> = {};
  for (const size of [16, 32, 48, 128]) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d')!;
    const padding = size === 128 ? 16 : 0;
    const scale = (size - 2 * padding) / (bottom - top);
    context.rect(padding, padding, size - 2 * padding, size - 2 * padding);
    context.clip();
    context.drawImage(image, (size - image.width * scale) / 2, padding - top * scale, image.width * scale, image.height * scale);
    out[size] = canvas.toDataURL('image/png').split(',')[1];
  }
  return out;
}, glove);
for (const [size, data] of Object.entries(icons)) {
  writeFileSync(`static/icons/${size}.png`, Buffer.from(data, 'base64'));
}
await browser.close();
