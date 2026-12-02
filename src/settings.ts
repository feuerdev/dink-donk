export const holdKeys = ['Shift', 'Alt', 'Meta', 'Space'] as const;
export type HoldKey = (typeof holdKeys)[number];

export interface Settings {
  sound: boolean;
  holdKey: HoldKey;
}

const defaults: Settings = { sound: true, holdKey: 'Shift' };

export async function loadSettings(): Promise<Settings> {
  return (await chrome.storage.sync.get(defaults)) as Settings;
}

export function saveSettings(changes: Partial<Settings>): Promise<void> {
  return chrome.storage.sync.set(changes);
}

export function onSettingsChanged(listener: (changes: Partial<Settings>) => void): () => void {
  const handle = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
    if (area !== 'sync') {
      return;
    }
    const next: Partial<Settings> = {};
    if ('sound' in changes) {
      next.sound = changes.sound.newValue as boolean;
    }
    if ('holdKey' in changes) {
      next.holdKey = changes.holdKey.newValue as HoldKey;
    }
    listener(next);
  };
  chrome.storage.onChanged.addListener(handle);
  return () => chrome.storage.onChanged.removeListener(handle);
}
