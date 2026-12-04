# Chrome Web Store listing

Everything the developer dashboard asks for, in the order it asks. Regenerate the images with `npm run store` after a visible change.

## Package

Upload `dink-donk-v<version>.zip` from the [latest release](https://github.com/feuerdev/dink-donk/releases/latest).

## Store listing

**Name** (from the manifest): Dink Donk

**Summary** (from the manifest, 132 characters at most): A tiny hand on a stick that points at things in the tab you share.

**Description:**

```
Dink Donk puts a small hand on a stick into the page, so it points at things in a tab you share in a video call. Pointer apps that draw on top of your screen don't show up when you share a single tab. Dink Donk draws inside the page, so everyone watching sees the hand, and it also shows when you share the whole window or screen.

How to use it
• Click the Dink Donk icon or press Alt+Shift+D to turn the hand on in the current tab. The first time, Dink Donk tells you what it reads and asks you to agree.
• Move the mouse and the hand follows on its stick. A click taps: the hand dips with a small sound, and nothing on the page gets clicked.
• Hold Space to click through to the page while the hand stays on. You can pick Shift, Option/Alt or Cmd/Win instead in the options.
• Press Esc, the shortcut or the icon again to turn it off. Reloading the page turns it off too.

Privacy
Dink Donk only gets access to the tab where you turn it on. Reloading the page or opening another one turns the hand off. In web apps that change pages without reloading, the hand stays on until you turn it off. While the hand is on, Dink Donk reads your mouse position, clicks and key presses there only to move the hand, play the tap sound, let clicks through and turn off on Esc. It never stores or sends them, and has no server, no analytics and no tracking. Chrome syncs your two settings between your browsers when Chrome sync is on.

The hand and its motion come from TinyHand by Kamran Ahmed (tinyhand.app), used under the MIT license. Dink Donk is open source: https://github.com/feuerdev/dink-donk
```

**Category:** Communication

**Language:** English

**Store icon:** [static/icons/128.png](../static/icons/128.png)

**Screenshots** (1280×800):

1. [screenshot-1-point.png](screenshot-1-point.png)
2. [screenshot-2-tap.png](screenshot-2-tap.png)
3. [screenshot-3-options.png](screenshot-3-options.png)

**Small promo tile** (440×280): [promo-small.png](promo-small.png)

**Homepage URL:** https://github.com/feuerdev/dink-donk

**Support URL:** https://github.com/feuerdev/dink-donk/issues

## Privacy practices

**Single purpose:**

```
Shows a pointing hand inside the current tab, so people watching a screen share see what the presenter points at.
```

**Permission justifications:**

- `activeTab`:
  ```
  Dink Donk draws the hand only in the tab where the user clicks the toolbar icon or presses the shortcut. activeTab grants access to that one tab instead of all sites.
  ```
- `scripting`:
  ```
  Injects the script that draws the hand into the active tab when the user turns it on.
  ```
- `storage`:
  ```
  Saves the user's two settings (whether the tap sound is on and which key lets clicks through), which Chrome syncs when Chrome sync is on, and remembers on this device that the user agreed to the welcome page.
  ```

**Remote code:** No, I am not using remote code.

**Data usage:** tick the user activity type (mouse position, clicks and key presses). Google requires disclosure even for data that is only processed locally. Dink Donk reads them in the tab to move the hand, play the tap sound, let clicks through and turn off on Esc, and never stores or sends them, and its welcome page asks for consent before the first use. Leave every other type unticked, and tick all three certifications.

**Privacy policy URL:** https://github.com/feuerdev/dink-donk/blob/main/PRIVACY.md
