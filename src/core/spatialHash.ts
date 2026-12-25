/** Uniform grid for broad-phase collision: only nearby objects get compared. */
export class SpatialHash<T extends { x: number; y: number }> {
  private cells = new Map<string, T[]>();
  constructor(private size = 64) {}
  clear() { this.cells.clear(); }
  insert(item: T) {
    const key = `${Math.floor(item.x / this.size)},${Math.floor(item.y / this.size)}`;
    const cell = this.cells.get(key);
    if (cell) cell.push(item); else this.cells.set(key, [item]);
  }
  /** Items in the 3x3 block around a point. Object radii must not exceed the cell size. */
  near(x: number, y: number): T[] {
    const cx = Math.floor(x / this.size), cy = Math.floor(y / this.size);
    const out: T[] = [];
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cy - 1; j <= cy + 1; j++) out.push(...(this.cells.get(`${i},${j}`) ?? []));
    return out;
  }
}
