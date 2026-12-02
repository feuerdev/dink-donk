export interface TapSound {
  play(): void;
  close(): void;
}

export function createTapSound(): TapSound {
  let context: AudioContext | null = null;

  function tone(audio: AudioContext, frequency: number, peak: number, decay: number) {
    const start = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + decay);
  }

  return {
    play() {
      context ??= new AudioContext();
      if (context.state === 'suspended') {
        context.resume();
      }
      tone(context, 1760, 0.25, 0.12);
      tone(context, 2640, 0.08, 0.06);
    },
    close() {
      context?.close();
      context = null;
    },
  };
}
