import glovePng from '../assets/glove.png';
import { aim, follow, glove, gripFollowPerFrame, gripTarget, pressReleasePerFrame, type Point } from './arm.ts';
import type { Mode, PointerState } from './messages.ts';
import { type HoldKey, loadSettings, onSettingsChanged } from './settings.ts';
import { createTapSound } from './sound.ts';

declare global {
  var dinkDonkToggle: (() => void) | undefined;
}

const hostStyle: Record<string, string> = {
  position: 'fixed',
  inset: '0',
  width: '100vw',
  height: '100vh',
  margin: '0',
  padding: '0',
  border: '0',
  background: 'transparent',
  overflow: 'hidden',
  cursor: 'none',
  'pointer-events': 'auto',
  'z-index': '2147483647',
};

const blockedEvents = ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu', 'pointerup'];

const modifierHeld: Record<Exclude<HoldKey, 'Space'>, (event: MouseEvent | KeyboardEvent) => boolean> = {
  Shift: event => event.shiftKey,
  Alt: event => event.altKey,
  Meta: event => event.metaKey,
};

function isTyping(event: Event): boolean {
  const target = event.composedPath()[0];
  if (target instanceof HTMLTextAreaElement || (target instanceof HTMLElement && target.isContentEditable)) {
    return true;
  }
  return target instanceof HTMLInputElement && !['button', 'checkbox', 'radio', 'range', 'color', 'file', 'image', 'reset', 'submit'].includes(target.type);
}

function report(mode: Mode) {
  const message: PointerState = { type: 'pointer-state', mode };
  chrome.runtime.sendMessage(message).catch(() => {});
}

function createToggle(): () => void {
  const handImage = createImageBitmap(new Blob([glovePng as Uint8Array<ArrayBuffer>], { type: 'image/png' }));
  let stop: (() => void) | null = null;

  function start(): () => void {
    const controller = new AbortController();
    const { signal } = controller;
    const sound = createTapSound();
    let soundOn = true;
    let holdKey: HoldKey | null = null;
    loadSettings().then(settings => {
      soundOn = settings.sound;
      holdKey = settings.holdKey;
    });
    const stopWatchingSettings = onSettingsChanged(changes => {
      if (changes.sound !== undefined) {
        soundOn = changes.sound;
      }
      if (changes.holdKey !== undefined) {
        holdKey = changes.holdKey;
        releaseHold();
      }
    });

    const host = document.createElement('dink-donk');
    host.setAttribute('popover', 'manual');
    for (const [property, value] of Object.entries(hostStyle)) {
      host.style.setProperty(property, value, 'important');
    }
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display: block; width: 100%; height: 100%;';
    host.attachShadow({ mode: 'closed' }).append(canvas);
    const context = canvas.getContext('2d')!;

    let image: ImageBitmap | null = null;
    let cursor: Point | null = null;
    let gripX: number | null = null;
    let press = 0;
    let held = false;
    let dirty = true;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let through = false;
    let spaceHeld = false;

    let modals = Array.from(document.querySelectorAll('dialog:modal'));

    function restack() {
      modals = modals.filter(modal => modal.isConnected && modal.matches(':modal'));
      const parent = modals.at(-1) ?? document.documentElement;
      if (host.parentElement === parent && host.matches(':popover-open')) {
        return;
      }
      if (host.matches(':popover-open')) {
        host.hidePopover();
      }
      parent.append(host);
      host.showPopover();
    }

    function releaseHold() {
      spaceHeld = false;
      setThrough(false);
    }

    function setThrough(next: boolean) {
      if (next === through) {
        return;
      }
      through = next;
      host.style.setProperty('pointer-events', through ? 'none' : 'auto', 'important');
      report(through ? 'through' : 'tap');
    }

    function followModifier(event: MouseEvent | KeyboardEvent) {
      if (holdKey !== null && holdKey !== 'Space') {
        setThrough(modifierHeld[holdKey](event));
      }
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      dirty = true;
    }

    function draw() {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (!cursor || !image || gripX === null) {
        return;
      }
      const pose = aim(cursor, gripX, height, press, glove);
      const blur = Math.max(1, pose.lift * 0.35) + 5 * press;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.shadowColor = `rgba(0, 0, 0, ${0.26 + 0.02 * press})`;
      context.shadowBlur = 2 * blur * ratio;
      context.shadowOffsetX = 0.6 * pose.lift * ratio;
      context.shadowOffsetY = pose.lift * ratio;
      context.translate(pose.grip.x, pose.grip.y);
      context.rotate(pose.angle + Math.PI / 2);

      const stickWidth = glove.stickWidth * pose.scale;
      const shine = context.createLinearGradient(-stickWidth / 2, 0, stickWidth / 2, 0);
      shine.addColorStop(0, '#000000');
      shine.addColorStop(0.35, '#121214');
      shine.addColorStop(0.55, '#3a3a3e');
      shine.addColorStop(1, '#000000');
      context.strokeStyle = shine;
      context.lineWidth = stickWidth;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(0, -pose.rodLength);
      context.stroke();

      context.drawImage(
        image,
        -glove.wrist.x * pose.scale,
        -pose.rodLength - glove.wrist.y * pose.scale,
        glove.width * pose.scale,
        glove.height * pose.scale,
      );
    }

    let last = performance.now();
    let frameRequest = 0;
    function frame(now: number) {
      const elapsed = Math.min(64, now - last);
      last = now;
      if (!host.isConnected) {
        restack();
      }
      if (cursor) {
        const target = gripTarget(cursor.x, width);
        gripX = gripX === null ? target : follow(gripX, target, gripFollowPerFrame, elapsed);
        if (!held && press > 0) {
          press = press < 0.002 ? 0 : follow(press, 0, pressReleasePerFrame, elapsed);
          dirty = true;
        }
        if (dirty || Math.abs(target - gripX) > 0.3) {
          draw();
          dirty = false;
        }
      }
      frameRequest = requestAnimationFrame(frame);
    }

    window.addEventListener('pointerdown', event => {
      followModifier(event);
      if (event.button !== 0) {
        return;
      }
      cursor = { x: event.clientX, y: event.clientY };
      held = true;
      press = 1;
      dirty = true;
      if (soundOn) {
        sound.play();
      }
    }, { signal, capture: true });
    window.addEventListener('pointerup', event => {
      if (event.button === 0) {
        held = false;
      }
    }, { signal, capture: true });
    const block = (event: Event) => {
      if (event.target === host) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    for (const type of blockedEvents) {
      window.addEventListener(type, block, { signal, capture: true });
    }
    window.addEventListener('pointermove', event => {
      followModifier(event);
      cursor = { x: event.clientX, y: event.clientY };
      dirty = true;
    }, { signal, capture: true, passive: true });
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        stop?.();
        return;
      }
      if (holdKey === 'Space' && event.code === 'Space' && (spaceHeld || !isTyping(event))) {
        event.preventDefault();
        event.stopImmediatePropagation();
        spaceHeld = true;
        setThrough(true);
        return;
      }
      followModifier(event);
    }, { signal, capture: true });
    window.addEventListener('keyup', event => {
      if (spaceHeld && event.code === 'Space') {
        event.preventDefault();
        event.stopImmediatePropagation();
        releaseHold();
        return;
      }
      followModifier(event);
    }, { signal, capture: true });
    window.addEventListener('blur', releaseHold, { signal });
    window.addEventListener('resize', resize, { signal });
    window.addEventListener('pagehide', () => stop?.(), { signal });
    document.addEventListener('fullscreenchange', () => {
      host.hidePopover();
      restack();
    }, { signal });
    const dialogs = new MutationObserver(records => {
      for (const { target } of records) {
        if (target instanceof HTMLDialogElement && target.matches(':modal') && !modals.includes(target)) {
          modals.push(target);
        }
      }
      restack();
    });
    dialogs.observe(document.documentElement, { subtree: true, attributeFilter: ['open'] });

    handImage.then(bitmap => {
      image = bitmap;
      dirty = true;
    });
    restack();
    resize();
    frameRequest = requestAnimationFrame(frame);
    report('tap');

    return () => {
      controller.abort();
      dialogs.disconnect();
      stopWatchingSettings();
      cancelAnimationFrame(frameRequest);
      sound.close();
      host.remove();
      report('off');
    };
  }

  return () => {
    if (stop) {
      stop();
      stop = null;
    } else {
      const end = start();
      stop = () => {
        end();
        stop = null;
      };
    }
  };
}

globalThis.dinkDonkToggle ??= createToggle();
globalThis.dinkDonkToggle();
