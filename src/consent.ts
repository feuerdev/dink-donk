export async function hasConsented(): Promise<boolean> {
  const { consented } = await chrome.storage.local.get({ consented: false });
  return consented as boolean;
}

export function giveConsent(): Promise<void> {
  return chrome.storage.local.set({ consented: true });
}

export async function toggleHand(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
}
