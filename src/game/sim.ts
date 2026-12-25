import { Pool } from '../core/pool';
import { SpatialHash } from '../core/spatialHash';

export const WIDTH = 960, HEIGHT = 600;
export interface Input { dx: number; dy: number; aimX: number; aimY: number; fire: boolean; dash: boolean }
export interface Bullet { x: number; y: number; vx: number; vy: number; alive: boolean }
export interface Enemy { x: number; y: number; hp: number; speed: number; r: number; target: number; alive: boolean }
export type GameEvent = 'shot' | 'kill' | 'hit' | 'wave';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

/** Pure game rules with no DOM access, so they can be unit tested. */
export class Sim {
  player = { x: WIDTH / 2, y: HEIGHT / 2, hp: 100, cooldown: 0, dash: 0, dashTime: 0 };
  panels = [{ x: 180, y: 150, hp: 100 }, { x: 780, y: 150, hp: 100 }, { x: 480, y: 480, hp: 100 }];
  bullets = new Pool<Bullet>(() => ({ x: 0, y: 0, vx: 0, vy: 0, alive: false }));
  enemies = new Pool<Enemy>(() => ({ x: 0, y: 0, hp: 0, speed: 0, r: 0, target: 0, alive: false }));
  events: GameEvent[] = [];
  score = 0;
  wave = 0;
  private queued = 0;
  private spawnTimer = 0;
  private hash = new SpatialHash<Enemy>();

  constructor(private random: () => number = Math.random) {}

  get over() { return this.player.hp <= 0 || this.panels.every(p => p.hp <= 0); }

  update(dt: number, input: Input) {
    if (this.over) return;
    this.movePlayer(dt, input);
    this.spawn(dt);
    this.moveEnemies(dt);
    this.moveBullets(dt);
  }

  private movePlayer(dt: number, i: Input) {
    const p = this.player;
    p.cooldown -= dt; p.dash -= dt; p.dashTime -= dt;
    if (i.dash && p.dash <= 0) { p.dashTime = 0.15; p.dash = 1.5; }
    const len = Math.max(1, Math.hypot(i.dx, i.dy));
    const speed = p.dashTime > 0 ? 800 : 260;
    p.x = clamp(p.x + (i.dx / len) * speed * dt, 14, WIDTH - 14);
    p.y = clamp(p.y + (i.dy / len) * speed * dt, 14, HEIGHT - 14);
    if (i.fire && p.cooldown <= 0) {
      const a = Math.atan2(i.aimY - p.y, i.aimX - p.x);
      Object.assign(this.bullets.spawn(), { x: p.x, y: p.y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620 });
      p.cooldown = 0.14;
      this.events.push('shot');
    }
  }

  private spawn(dt: number) {
    if (this.queued === 0 && !this.enemies.items.some(e => e.alive)) {
      this.wave++;
      this.queued = 4 + this.wave * 3;
      this.spawnTimer = 1.5;
      this.events.push('wave');
    }
    this.spawnTimer -= dt;
    if (this.queued === 0 || this.spawnTimer > 0) return;
    this.queued--;
    this.spawnTimer = Math.max(0.2, 0.9 - this.wave * 0.06);
    const heavy = this.wave > 2 && this.random() < 0.2;
    const live = this.panels.map((panel, n) => (panel.hp > 0 ? n : -1)).filter(n => n >= 0);
    Object.assign(this.enemies.spawn(), {
      x: this.random() < 0.5 ? -20 : WIDTH + 20,
      y: this.random() * HEIGHT,
      hp: heavy ? 5 : 1,
      r: heavy ? 22 : 12,
      speed: (heavy ? 45 : 75) + this.wave * 4,
      // -1 means this surge hunts the player instead of a panel
      target: this.random() < 0.35 ? -1 : live[Math.floor(this.random() * live.length)],
    });
  }

  private moveEnemies(dt: number) {
    this.hash.clear();
    for (const e of this.enemies.items) {
      if (!e.alive) continue;
      if (e.target >= 0 && this.panels[e.target].hp <= 0) e.target = -1;
      const goal = e.target < 0 ? this.player : this.panels[e.target];
      const a = Math.atan2(goal.y - e.y, goal.x - e.x);
      e.x += Math.cos(a) * e.speed * dt;
      e.y += Math.sin(a) * e.speed * dt;
      const touchesPlayer = dist(e.x, e.y, this.player.x, this.player.y) < e.r + 12;
      if (touchesPlayer || (e.target >= 0 && dist(e.x, e.y, goal.x, goal.y) < e.r + 28)) {
        const victim = touchesPlayer ? this.player : goal;
        victim.hp = Math.max(0, victim.hp - (e.r > 12 ? 30 : 12));
        e.alive = false;
        this.events.push('hit');
      } else this.hash.insert(e);
    }
  }

  private moveBullets(dt: number) {
    for (const b of this.bullets.items) {
      if (!b.alive) continue;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 0 || b.x > WIDTH || b.y < 0 || b.y > HEIGHT) { b.alive = false; continue; }
      const hit = this.hash.near(b.x, b.y).find(e => e.alive && dist(b.x, b.y, e.x, e.y) < e.r + 4);
      if (!hit) continue;
      b.alive = false;
      if (--hit.hp <= 0) {
        hit.alive = false;
        this.score += hit.r > 12 ? 50 : 10;
        this.events.push('kill');
      }
    }
  }
}
