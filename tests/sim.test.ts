import { describe, expect, it } from 'vitest';
import { Sim, type Input } from '../src/game/sim';
import { SpatialHash } from '../src/core/spatialHash';
import { Pool } from '../src/core/pool';

const idle: Input = { dx: 0, dy: 0, aimX: 0, aimY: 0, fire: false, dash: false };

describe('Sim', () => {
  it('starts at wave 1', () => {
    const sim = new Sim(() => 0.5);
    sim.update(1 / 60, idle);
    expect(sim.wave).toBe(1);
  });
  it('keeps the drone inside the arena', () => {
    const sim = new Sim(() => 0.5);
    for (let i = 0; i < 200; i++) sim.update(1 / 60, { ...idle, dx: -1 });
    expect(sim.player.x).toBe(14);
  });
  it('ends when every panel is destroyed', () => {
    const sim = new Sim();
    sim.panels.forEach(p => (p.hp = 0));
    expect(sim.over).toBe(true);
  });
});

describe('engine', () => {
  it('finds only nearby objects', () => {
    const hash = new SpatialHash<{ x: number; y: number }>();
    hash.insert({ x: 10, y: 10 });
    hash.insert({ x: 500, y: 500 });
    expect(hash.near(20, 20)).toHaveLength(1);
  });
  it('reuses dead objects', () => {
    const pool = new Pool(() => ({ alive: false }));
    const first = pool.spawn();
    first.alive = false;
    expect(pool.spawn()).toBe(first);
  });
});
