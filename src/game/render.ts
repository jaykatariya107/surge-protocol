import { Sim, WIDTH, HEIGHT } from './sim';

const C = { board: '#0f2a33', trace: '#1d4652', copper: '#d8893a', signal: '#7fe3d4', surge: '#ff5d5d', paper: '#e8f1ee' };

export function render(g: CanvasRenderingContext2D, sim: Sim, time: number) {
  const circle = (x: number, y: number, r: number, color: string) => {
    g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  g.fillStyle = C.board; g.fillRect(0, 0, WIDTH, HEIGHT);

  // Live wires: current flows toward healthy panels
  g.lineWidth = 3; g.setLineDash([14, 10]); g.lineDashOffset = -time * 40;
  for (const p of sim.panels) {
    g.strokeStyle = p.hp > 0 ? C.copper : C.trace;
    g.beginPath(); g.moveTo(WIDTH / 2, 0); g.lineTo(WIDTH / 2, p.y); g.lineTo(p.x, p.y); g.stroke();
  }
  g.setLineDash([]);

  for (const p of sim.panels) {
    g.fillStyle = C.trace; g.fillRect(p.x - 30, p.y - 30, 60, 60);
    g.strokeStyle = p.hp > 0 ? C.copper : C.surge; g.strokeRect(p.x - 30, p.y - 30, 60, 60);
    g.fillStyle = C.signal; g.fillRect(p.x - 30, p.y + 38, 0.6 * p.hp, 6);
  }
  for (const b of sim.bullets.items) if (b.alive) circle(b.x, b.y, 4, C.paper);
  for (const e of sim.enemies.items) if (e.alive) {
    g.fillStyle = C.surge; g.beginPath();
    for (let i = 0; i < 12; i++) { // jagged spark shape
      const a = (i / 12) * Math.PI * 2 + time * 3, r = i % 2 ? e.r * 0.55 : e.r * 1.2;
      g.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
    }
    g.fill();
  }
  circle(sim.player.x, sim.player.y, 14, C.signal);
  circle(sim.player.x, sim.player.y, 6, C.board);

  g.fillStyle = C.paper; g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText(`Wave ${sim.wave}   Score ${sim.score}   Drone ${sim.player.hp}%`, 16, 28);
}

export function overlay(g: CanvasRenderingContext2D, title: string, lines: string[]) {
  g.fillStyle = 'rgba(15,42,51,.88)'; g.fillRect(0, 0, WIDTH, HEIGHT);
  g.textAlign = 'center';
  g.fillStyle = C.copper; g.font = '800 56px system-ui, sans-serif';
  g.fillText(title, WIDTH / 2, 230);
  g.fillStyle = C.paper; g.font = '20px system-ui, sans-serif';
  lines.forEach((line, i) => g.fillText(line, WIDTH / 2, 290 + i * 34));
}
