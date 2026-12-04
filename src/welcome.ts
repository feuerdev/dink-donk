import { giveConsent, toggleHand } from './consent.ts';

const tabId = Number(new URLSearchParams(location.search).get('tab'));

document.getElementById('agree')!.addEventListener('click', async () => {
  await giveConsent();
  await toggleHand(tabId).catch(() => {});
  await chrome.tabs.update(tabId, { active: true }).catch(() => {});
  window.close();
});
