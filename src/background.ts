import { hasConsented, toggleHand } from './consent.ts';
import type { Mode, PointerState } from './messages.ts';

const badges: Record<Mode, { text: string; color: string }> = {
  off: { text: '', color: '#8754f2' },
  tap: { text: 'ON', color: '#8754f2' },
  through: { text: 'THRU', color: '#16a87a' },
};

chrome.action.onClicked.addListener(async tab => {
  if (tab.id === undefined) {
    return;
  }
  if (!(await hasConsented())) {
    await chrome.tabs.create({ url: `welcome.html?tab=${tab.id}`, index: tab.index + 1 });
    return;
  }
  try {
    await toggleHand(tab.id);
  } catch {
    await chrome.action.setBadgeText({ tabId: tab.id, text: '' });
  }
});

chrome.runtime.onMessage.addListener((message: PointerState, sender) => {
  const tabId = sender.tab?.id;
  if (message.type !== 'pointer-state' || tabId === undefined || sender.frameId !== 0) {
    return;
  }
  const badge = badges[message.mode];
  chrome.action.setBadgeBackgroundColor({ tabId, color: badge.color });
  chrome.action.setBadgeText({ tabId, text: badge.text });
});
