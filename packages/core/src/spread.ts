interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Moves markers that would cover each other just far enough apart to read them. For drawing only:
 * places and the text version keep using the real positions.
 */
export function spreadOut<T extends Point>(items: readonly T[], gap: number): T[] {
  const points = items.map(({ x, y }) => ({ x, y }));
  for (let pass = 0; pass < 30; pass++)
    points.forEach((a, i) => {
      points.slice(i + 1).forEach((b, offset) => {
        const distance = Math.hypot(b.x - a.x, b.y - a.y);
        if (distance >= gap) return;
        // Exactly the same spot has no direction, so each pair gets its own.
        const angle = distance > 0 ? Math.atan2(b.y - a.y, b.x - a.x) : i + offset;
        const push = (gap - distance) / 2;
        a.x = inside(a.x - Math.cos(angle) * push);
        a.y = inside(a.y - Math.sin(angle) * push);
        b.x = inside(b.x + Math.cos(angle) * push);
        b.y = inside(b.y + Math.sin(angle) * push);
      });
    });
  return items.map((item, i) => ({ ...item, ...points[i] }));
}

const inside = (value: number) => Math.min(97, Math.max(3, value));
