import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aim, follow, glove, gripTarget, handFraction, tipOf } from '../src/arm.ts';

const viewport = { width: 1280, height: 800 };

test('the fingertip lands on the cursor anywhere in the viewport', () => {
  for (const cursor of [{ x: 640, y: 400 }, { x: 20, y: 20 }, { x: 1260, y: 30 }, { x: 900, y: 650 }]) {
    for (const press of [0, 1]) {
      const pose = aim(cursor, gripTarget(cursor.x, viewport.width), viewport.height, press, glove);
      const tip = tipOf(pose, glove);
      assert.ok(Math.hypot(tip.x - cursor.x, tip.y - cursor.y) < 0.01, `tip ${JSON.stringify(tip)} for ${JSON.stringify(cursor)}`);
    }
  }
});

test('the hand is 13% of the viewport height and shrinks a little when pressed', () => {
  const handHeight = (press: number) => (glove.wrist.y - glove.tip.y) * aim({ x: 640, y: 400 }, 900, viewport.height, press, glove).scale;
  assert.equal(Math.round(handHeight(0)), Math.round(handFraction * viewport.height));
  assert.ok(handHeight(1) < handHeight(0));
});

test('the grip stays below the bottom edge, leaning right of the cursor', () => {
  const pose = aim({ x: 300, y: 400 }, gripTarget(300, viewport.width), viewport.height, 0, glove);
  assert.ok(pose.grip.y > viewport.height);
  assert.ok(pose.grip.x > 300);
});

test('the grip follows at the same pace regardless of frame rate', () => {
  const at60 = Array.from({ length: 6 }).reduce<number>(x => follow(x, 100, 0.08, 1000 / 60), 0);
  const at30 = Array.from({ length: 3 }).reduce<number>(x => follow(x, 100, 0.08, 1000 / 30), 0);
  assert.ok(Math.abs(at60 - at30) < 1e-9);
});

test('the fingertip reaches the bottom-right corner of a narrow viewport', () => {
  const cursor = { x: 620, y: 780 };
  const pose = aim(cursor, gripTarget(cursor.x, 640), 800, 0, glove);
  const tip = tipOf(pose, glove);
  assert.ok(Math.hypot(tip.x - cursor.x, tip.y - cursor.y) < 0.5, `tip ${JSON.stringify(tip)}`);
});

test('the fingertip reaches the bottom edge right above the grip', () => {
  const cursor = { x: 639, y: 1199 };
  const pose = aim(cursor, gripTarget(cursor.x, 640), 1200, 0, glove);
  const tip = tipOf(pose, glove);
  assert.ok(Math.hypot(tip.x - cursor.x, tip.y - cursor.y) < 0.5, `tip ${JSON.stringify(tip)}`);
});
