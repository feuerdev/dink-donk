# Dink Donk

A Chrome extension that draws a pointing hand on a stick inside the page, so it shows up when you share a single Chrome tab. The hand image, its motion and the geometry in [src/arm.ts](src/arm.ts) come from [TinyHand](https://github.com/nilbuild/tinyhand) under MIT, see [LICENSE](LICENSE).

PRs have no CI. The agent that implements a change verifies it before its PR is ready.

## Verification

| Change                                | Run                                             |
| ------------------------------------- | ----------------------------------------------- |
| Any code                              | `npm run check`                                 |
| Anything the presenter or viewer sees | also load `dist/` unpacked and try it in Chrome |
| Only Markdown                         | nothing                                         |

`npm run check` runs the typecheck, the geometry tests and the browser tests. The browser tests load `dist/` into Playwright's Chromium, click the real toolbar action through CDP `Extensions.triggerAction`, and check the hand in a real tab-capture frame. Install that browser once with `npx playwright install chromium`.

Compare screenshots and other Buffers with `a.equals(b)` and a short message. When `assert.deepEqual` fails on two screenshots, Node diffs them and can use more than 10 GB of memory.

The PR description has a Verification section: the head commit, each command with its result, and what you tried in Chrome.

## Behaviour

- The toolbar action injects the content script on demand (`activeTab` and `scripting`, no host permissions). The first time, it opens `welcome.html` instead, which asks for consent as the Chrome Web Store requires for user data, then turns the hand on in the original tab. A full page load turns the hand off. Same-document navigation keeps it on.
- [PRIVACY.md](PRIVACY.md) and [store/LISTING.md](store/LISTING.md) describe what the extension reads. Keep them in line with `src/` and `static/welcome.html`.
- While the hand is on, a click only taps. Holding the hold key from the options (Space by default) lets clicks through.
- Known limits: nested scroll areas don't scroll under the overlay, the hand stops following over cross-origin iframes while clicks go through, and two native modals that were opened in reverse DOM order before the hand was turned on can put the overlay in the inert one.

## Releases

A push to `main` that changes the `version` in [static/manifest.json](static/manifest.json) runs `npm run check` in GitHub Actions and publishes a release `v<version>` with the zip to load unpacked. To release, bump the version in a PR and merge it. A version that already has a release is skipped.

## Store

[store/LISTING.md](store/LISTING.md) holds the Chrome Web Store listing text and privacy answers. `npm run store` regenerates the store images in `store/` from the built extension on the demo pages in `tools/store/`. Rerun it after a change the hand or the options page shows, and look at every image.
