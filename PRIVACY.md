# Privacy policy

Dink Donk has no server, no analytics and no tracking. It never sends what you do in a page anywhere.

## What it handles

- **Mouse position, clicks and key presses in the tab where you turn the hand on.** While the hand is on, Dink Donk reads them only to move the hand, play the tap sound, let clicks through while you hold the click-through key, and turn off when you press Esc. They stay in that page, are never stored or sent anywhere, and stop being read when you turn the hand off.
- **Your two settings.** Whether the tap sound is on and which key lets clicks through are saved with `chrome.storage.sync`. When Chrome sync is on, Chrome syncs them between your own browsers through your Google account.
- **That you agreed to this.** The first time you turn the hand on, Dink Donk asks you to agree to the above and remembers your answer on this device.

## Permissions

- `activeTab` and `scripting`: when you click the toolbar icon or press the shortcut, Chrome gives Dink Donk temporary access to that tab. Dink Donk uses it only to draw the hand there. Reloading the page or opening another one turns the hand off. In web apps that change pages without reloading, the hand stays on until you turn it off. It has no access to other tabs or sites.
- `storage`: saves the two settings and your agreement.

## Limited Use

The use of information received by Dink Donk adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the [Limited Use](https://developer.chrome.com/docs/webstore/program-policies/limited-use) requirements.

## Contact

Questions go to the issues of [feuerdev/dink-donk](https://github.com/feuerdev/dink-donk/issues).
