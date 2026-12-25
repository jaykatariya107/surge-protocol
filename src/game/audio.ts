import type { GameEvent } from './sim';

/** Sound effects synthesised with the Web Audio API, so there are no asset files. */
let ctx: AudioContext | undefined;
export const unlockAudio = () => { ctx ??= new AudioContext(); void ctx.resume(); };

const tones: Record<GameEvent, [number, number, OscillatorType]> = {
  shot: [660, 0.04, 'square'], kill: [220, 0.1, 'sawtooth'],
  hit: [90, 0.25, 'sawtooth'], wave: [440, 0.4, 'triangle'],
};

export function play(event: GameEvent) {
  if (!ctx) return;
  const [freq, length, type] = tones[event];
  const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime;
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.05, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + length);
}
