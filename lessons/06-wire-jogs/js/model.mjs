// Pure mathematical model for Lesson 06: Wire Stretching & Orthogonal Jogs.
// Zero-delta parity with authoring/06-wire-jogs/model-check.py.

export const LECTURE = {
  cells: { A: [0, 2, 4, 5], B: [5, 2, 9, 5], C: [10, 1, 14, 6] },
  wireY: 7, origRightX: 16, refitRightX: 14,
};

export const LAB = {
  cells: { D1: [0, 1, 3, 4], K1: [5, 2, 9, 8], K2: [12, 2, 16, 7], D2: [18, 1, 21, 5] },
  wireY: 6, wireStartX: 3, origRightX: 23, refitRightX: 21,
};

export function manhattan(pts) {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    s += Math.abs(pts[i + 1][0] - pts[i][0]) + Math.abs(pts[i + 1][1] - pts[i][1]);
  }
  return s;
}

export function evaluateLecture({ bTop = 5, refit = true, useJog = false, minGap = 1 } = {}) {
  const rightX = refit ? LECTURE.refitRightX : LECTURE.origRightX;
  const wy = LECTURE.wireY;
  const overhang = rightX - LECTURE.refitRightX;
  const clearance = wy - bTop;
  const collidesStraight = clearance < minGap;
  let pts, jogged, effClearance;
  if (collidesStraight && useJog) {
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
    bTop, rightX, overhang, straightClearance: clearance, collidesStraight,
    jogged, effClearance, pts, length, penalty,
    legal: overhang === 0 && effClearance >= minGap,
  };
}

export function evaluateLab({ refit = true, mode = "single-span", jy = 9, minGap = 1 } = {}) {
  const wx0 = LAB.wireStartX, wy = LAB.wireY;
  const rx = refit ? LAB.refitRightX : LAB.origRightX;
  const overhang = rx - LAB.refitRightX;
  const k1Top = LAB.cells.K1[3], k2Top = LAB.cells.K2[3];
  let pts, k1Clr, k2Clr;
  if (mode === "straight") {
    pts = [[wx0, wy], [rx, wy]];
    k1Clr = wy - k1Top;
    k2Clr = wy - k2Top;
  } else if (mode === "single-span") {
    pts = [[wx0, wy], [4, wy], [4, jy], [17, jy], [17, wy], [rx, wy]];
    k1Clr = jy - k1Top;
    k2Clr = jy - k2Top;
  } else {
    const jy2 = Math.max(wy, k2Top + minGap);
    pts = [[wx0, wy], [4, wy], [4, jy], [10, jy], [10, wy], [11, wy], [11, jy2], [17, jy2], [17, wy], [rx, wy]];
    k1Clr = jy - k1Top;
    k2Clr = jy2 - k2Top;
  }
  const length = manhattan(pts);
  const penalty = length - (rx - wx0);
  const blockers = [];
  if (k1Clr < minGap) blockers.push("K1");
  if (k2Clr < minGap) blockers.push("K2");
  const checks = {
    "wire-K1": { active: true, clearance: k1Clr, margin: k1Clr - minGap },
    "wire-K2": { active: true, clearance: k2Clr, margin: k2Clr - minGap },
    "wire-D1": { active: false, clearance: null, margin: null },
    "wire-D2": { active: false, clearance: null, margin: null },
  };
  return {
    refit, mode, jy, minGap, rightX: rx, overhang, pts, length, penalty,
    blockers, checks, legal: overhang === 0 && blockers.length === 0,
  };
}
