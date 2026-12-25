/** Object pool: reuses bullets and enemies to avoid garbage-collection stutter. */
export class Pool<T extends { alive: boolean }> {
  readonly items: T[] = [];
  constructor(private create: () => T) {}
  spawn(): T {
    let item = this.items.find(i => !i.alive);
    if (!item) { item = this.create(); this.items.push(item); }
    item.alive = true;
    return item;
  }
  clear() { for (const i of this.items) i.alive = false; }
}
