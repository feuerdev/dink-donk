import type { PointerState } from './messages.ts';

chrome.action.onClicked.addListener(async tab => {
  if (tab.id === undefined) {
    return;
  }
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
  } catch {
    await chrome.action.setBadgeText({ tabId: tab.id, text: '' });
  }
});

chrome.runtime.onMessage.addListener((message: PointerState, sender) => {
  const tabId = sender.tab?.id;
  if (message.type !== 'pointer-state' || tabId === undefined || sender.frameId !== 0) {
    return;
  }
  chrome.action.setBadgeBackgroundColor({ tabId, color: '#8754f2' });
  chrome.action.setBadgeText({ tabId, text: message.on ? 'ON' : '' });
});
