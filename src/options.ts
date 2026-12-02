import { loadSettings, saveSettings } from './settings.ts';

const sound = document.getElementById('sound') as HTMLInputElement;

loadSettings().then(settings => {
  sound.checked = settings.sound;
});

sound.addEventListener('change', () => {
  saveSettings({ sound: sound.checked });
});
