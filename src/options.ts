import { type HoldKey, loadSettings, saveSettings } from './settings.ts';

const sound = document.getElementById('sound') as HTMLInputElement;
const holdKey = document.getElementById('hold-key') as HTMLSelectElement;

loadSettings().then(settings => {
  sound.checked = settings.sound;
  holdKey.value = settings.holdKey;
});

sound.addEventListener('change', () => {
  saveSettings({ sound: sound.checked });
});

holdKey.addEventListener('change', () => {
  saveSettings({ holdKey: holdKey.value as HoldKey });
});
