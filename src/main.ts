import { startLoop } from './core/loop';
import { Sim, WIDTH, HEIGHT, type Input } from './game/sim';
import { render, overlay } from './game/render';
import { play, unlockAudio } from './game/audio';

const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d')!;
const keys = new Set<string>();
const pointer = { x: 0, y: 0, down: false, touch: false, startX: 0, startY: 0 };
let sim = new Sim();
let state: 'menu' | 'playing' | 'paused' | 'over' = 'menu';
let time = 0;
let best = 0;
try { best = Number(localStorage.getItem('surge-best')) || 0; } catch { /* storage blocked */ }

function begin() {
  unlockAudio();
  if (state === 'over' || state === 'menu') sim = new Sim();
  state = 'playing';
}

addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  keys.add(e.code);
  if (e.code === 'Enter' && state !== 'playing') begin();
  else if (e.code === 'KeyP') state = state === 'playing' ? 'paused' : state === 'paused' ? 'playing' : state;
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); pointer.down = false; if (state === 'playing') state = 'paused'; });

function track(e: PointerEvent) {
  const box = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - box.left) / box.width) * WIDTH;
  pointer.y = ((e.clientY - box.top) / box.height) * HEIGHT;
}
canvas.addEventListener('pointerdown', e => {
  track(e);
  Object.assign(pointer, { down: true, touch: e.pointerType === 'touch', startX: pointer.x, startY: pointer.y });
  if (state !== 'playing') begin();
});
canvas.addEventListener('pointermove', track);
addEventListener('pointerup', () => (pointer.down = false));
addEventListener('pointercancel', () => (pointer.down = false));

const held = (...codes: string[]) => (codes.some(c => keys.has(c)) ? 1 : 0);

function readInput(): Input {
  const input: Input = {
    dx: held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'),
    dy: held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp'),
    aimX: pointer.x, aimY: pointer.y, fire: pointer.down, dash: keys.has('Space'),
  };
  if (pointer.touch && pointer.down) {
    // Touch: drag to steer, auto-aim at the closest surge
    input.dx = (pointer.x - pointer.startX) / 40;
    input.dy = (pointer.y - pointer.startY) / 40;
    const { x, y } = sim.player;
    const [target] = sim.enemies.items.filter(e => e.alive)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    input.fire = !!target;
    if (target) { input.aimX = target.x; input.aimY = target.y; }
  }
  return input;
}

startLoop(
  dt => {
    time += dt;
    if (state !== 'playing') return;
    sim.update(dt, readInput());
    sim.events.splice(0).forEach(play);
    if (sim.over) {
      state = 'over';
      best = Math.max(best, sim.score);
      try { localStorage.setItem('surge-best', String(best)); } catch { /* storage blocked */ }
    }
  },
  () => {
    render(g, sim, time);
    if (state === 'menu') overlay(g, 'Surge Protocol', ['Protect the three panels from power surges.',
      'WASD to move, hold mouse to fire, Space to dash, P to pause.', 'Click or press Enter to start.']);
    if (state === 'paused') overlay(g, 'Paused', ['Click or press P to resume.']);
    if (state === 'over') overlay(g, 'Grid down', [`Score ${sim.score}, best ${best}`, 'Click or press Enter to retry.']);
  },
);
