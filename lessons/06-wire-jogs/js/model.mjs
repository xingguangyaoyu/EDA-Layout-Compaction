export const COMPACTED = {
  chip: [0, 0, 20, 12],
  min_gap: 1,
  cells: {
    A: [0, 2, 4, 5],
    B: [5, 2, 9, 5],
    C: [10, 1, 14, 6],
  },
  orig_wire: [4, 7, 16, 7],
  wire_y: 7,
};

export function manhattan(pts) {
  let sum = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    sum += Math.abs(pts[i + 1][0] - pts[i][0]) + Math.abs(pts[i + 1][1] - pts[i][1]);
  }
  return sum;
}

export function evaluate(bTop, refit, useJog, minGap = 1) {
  const rightX = refit ? 14 : 16;
  const wy = COMPACTED.wire_y;
  const overhang = rightX - 14;
  const clearance = wy - bTop;
  const collides = clearance < minGap;
  let pts, jogged, effClearance;
  if (collides && useJog) {
    const dy = bTop + minGap;
    pts = [[4, wy], [4, dy], [10, dy], [10, wy], [rightX, wy]];
    jogged = true;
    effClearance = dy - bTop;
  } else {
    pts = [[4, wy], [rightX, wy]];
    jogged = false;
    effClearance = clearance;
  }
  const length = manhattan(pts);
  const penalty = length - (rightX - 4);
  return {
    bTop,
    rightX,
    overhang,
    straightClearance: clearance,
    collidesStraight: collides,
    jogged,
    effClearance,
    pts,
    length,
    penalty,
    legal: overhang === 0 && effClearance >= minGap,
  };
}
