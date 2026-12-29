export const BASE = [
  { id: "A", x0: 0, y0: 2, w: 4, h: 3 },
  { id: "B", x0: 8, y0: 2, w: 4, h: 3 },
  { id: "C", x0: 16, y0: 1, w: 4, h: 5 },
];

export function compact1dX({ minGap = 1, pinA = false, pinB = false } = {}) {
  const xs = {}, deltas = {};
  BASE.forEach((c, i) => {
    let nx;
    if ((c.id === "A" && pinA) || (c.id === "B" && pinB)) nx = c.x0;
    else if (i === 0) nx = 0;
    else { const p = BASE[i - 1]; nx = xs[p.id] + p.w + minGap; }
    xs[c.id] = nx;
    deltas[c.id] = nx - c.x0;
  });
  const xs2 = {};
  BASE.forEach((c, i) => {
    if ((c.id === "A" && pinA) || (c.id === "B" && pinB)) xs2[c.id] = c.x0;
    else if (i === 0) xs2[c.id] = 0;
    else { const p = BASE[i - 1]; xs2[c.id] = xs2[p.id] + p.w + minGap; }
  });
  const pass2Moved = BASE.filter((c) => xs2[c.id] !== xs[c.id]).length;
  const width = Math.max(...BASE.map((c) => xs[c.id] + c.w));
  return { xs, deltas, width, saved: 20 - width, pass2Moved, yUnchanged: true };
}
