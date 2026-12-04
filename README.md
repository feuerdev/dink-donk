# Dink Donk

A tiny hand on a stick that points at things in the Chrome tab you share. Screen-sharing
overlays like [TinyHand](https://tinyhand.app) stay invisible when you share a single tab,
because Chrome only captures the page. Dink Donk draws its hand inside the page, so everyone
watching the tab sees it.

The hand, its motion and its geometry come from TinyHand by Kamran Ahmed, under the MIT
license. See [LICENSE](LICENSE). Dink Donk never sends what you do in a page anywhere, see [PRIVACY.md](PRIVACY.md).

## Install

Download `dink-donk-<version>.zip` from the [latest release](https://github.com/feuerdev/dink-donk/releases/latest) and unzip it. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and choose the unzipped folder.

## Use

| | |
|---|---|
| Click the toolbar icon, or **Alt+Shift+D** | Turn the hand on or off in the current tab. The first time, a page asks you to agree to what it reads |
| Click | Tap (nothing underneath gets clicked) |
| Hold **Space** while clicking | Click through to the page. The key can be changed in the options |
| **Esc** | Turn the hand off |

Reloading or leaving the page turns the hand off. The tap sound can be turned off in the
extension's options.

## Develop

```sh
npm install
npm run build      # writes the extension to dist/
npm run typecheck
npm test           # arm geometry
npm run e2e        # loads dist/ in Chromium and checks it through a real tab capture
npm run check      # all of the above
```

Load `dist/` with **Load unpacked** on `chrome://extensions` (Developer mode on).
`node tools/icons.ts` regenerates the icons from `assets/glove.png`.
