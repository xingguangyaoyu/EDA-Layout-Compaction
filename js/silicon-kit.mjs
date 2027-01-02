// Shared Physical-Depth Precision VLSI SVG Kit (Direction 1 v4).
// Used across Lessons 01–09 for cohesive silicon blocks, floating brushed-metal M1 wires,
// copper-bronze polysilicon gates, tungsten contacts, CAD calipers, and constraint-graph nodes.

export const PAL = {
  INK: "#14161A",
  INK_SOFT: "#434A54",
  MUTED: "#64748B",
  LINE: "rgba(15,23,42,0.14)",
  GRID: "rgba(15,23,42,0.08)",
  GRID_SOFT: "rgba(15,23,42,0.035)",
  TEAL: "#165E50",
  TEAL_DEEP: "#11473C",
  COBALT: "#1E5086",
  COBALT_DEEP: "#163B63",
  SLATE: "#383F4B",
  VIOLET: "#5B44A8",
  CRIMSON: "#C92A2A",
  CRIMSON_DEEP: "#9B1C1C",
  AMBER: "#8F470A",
  YELLOW: "#F2E205",
  YELLOW_DARK: "#D4C500",
  POLY: "#A65E3E",
  SANS: "'Segoe UI Variable Display','Noto Sans SC','PingFang SC','Segoe UI','Microsoft YaHei UI',sans-serif",
  MONO: "'JetBrains Mono','Cascadia Code',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace",
};

export const CELL_STYLE = {
  A: { grad: "cell-a", lip: "#8ABFAF", stroke: PAL.TEAL, text: PAL.TEAL_DEEP },
  B: { grad: "cell-b", lip: "#8AAFD6", stroke: PAL.COBALT, text: PAL.COBALT_DEEP },
  C: { grad: "cell-c", lip: "#A4AEB9", stroke: PAL.SLATE, text: PAL.INK },
  D: { grad: "cell-d", lip: "#AFA2D8", stroke: PAL.VIOLET, text: "#3F2D7A" },
  E: { grad: "cell-a", lip: "#8ABFAF", stroke: PAL.TEAL, text: PAL.TEAL_DEEP },
  F: { grad: "cell-c", lip: "#A4AEB9", stroke: PAL.SLATE, text: PAL.INK },
  BAD: { grad: "cell-bad", lip: "#DF8480", stroke: PAL.CRIMSON, text: PAL.CRIMSON_DEEP },
};

export function textW(str, unit = 6.2) {
  let w = 0;
  for (const ch of String(str || "")) {
    w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? unit * 1.72 : unit;
  }
  return w;
}

export function siliconDefs(pfx = "sk-") {
  return `<defs>
    <linearGradient id="${pfx}wafer-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F8F9FB"/><stop offset="100%" stop-color="#ECEFF4"/>
    </linearGradient>
    <linearGradient id="${pfx}cell-a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E6F5F0"/><stop offset="100%" stop-color="#C9E5DB"/>
    </linearGradient>
    <linearGradient id="${pfx}cell-b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E5F0FB"/><stop offset="100%" stop-color="#C8DCF2"/>
    </linearGradient>
    <linearGradient id="${pfx}cell-c" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#EEF0F3"/><stop offset="100%" stop-color="#D7DDE4"/>
    </linearGradient>
    <linearGradient id="${pfx}cell-d" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#EFEBF8"/><stop offset="100%" stop-color="#DBD2F0"/>
    </linearGradient>
    <linearGradient id="${pfx}cell-bad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FDECEB"/><stop offset="100%" stop-color="#F6D0CD"/>
    </linearGradient>
    <linearGradient id="${pfx}m1-metal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#525B6B"/><stop offset="38%" stop-color="#1E232B"/><stop offset="100%" stop-color="#3A414E"/>
    </linearGradient>
    <linearGradient id="${pfx}m1-amber" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#B9651E"/><stop offset="45%" stop-color="#8F470A"/><stop offset="100%" stop-color="#A65514"/>
    </linearGradient>
    <pattern id="${pfx}hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(20,24,31,0.12)" stroke-width="1.2"/>
    </pattern>
    <pattern id="${pfx}viol" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <rect width="8" height="8" fill="rgba(201,42,42,0.18)"/>
      <line x1="0" y1="0" x2="0" y2="8" stroke="#C92A2A" stroke-width="2.4"/>
    </pattern>
    <filter id="${pfx}cell-sh" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#0F172A" flood-opacity="0.14"/>
    </filter>
    <filter id="${pfx}drag-sh" x="-24%" y="-24%" width="148%" height="160%">
      <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#0F172A" flood-opacity="0.22"/>
    </filter>
    <filter id="${pfx}wire-sh" x="-10%" y="-60%" width="120%" height="260%">
      <feDropShadow dx="0" dy="5" stdDeviation="3" flood-color="#0F172A" flood-opacity="0.22"/>
    </filter>
    <filter id="${pfx}tag-sh" x="-18%" y="-25%" width="136%" height="165%">
      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity="0.12"/>
    </filter>
    <marker id="${pfx}arr-ink" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0,1 L7,4 L0,7 z" fill="${PAL.INK}"/>
    </marker>
    <marker id="${pfx}arr-teal" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0,1 L7,4 L0,7 z" fill="${PAL.TEAL}"/>
    </marker>
    <marker id="${pfx}arr-amber" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0,1 L7,4 L0,7 z" fill="${PAL.AMBER}"/>
    </marker>
    <marker id="${pfx}arr-bad" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0,1 L7,4 L0,7 z" fill="${PAL.CRIMSON}"/>
    </marker>
  </defs>`;
}

export function drawWaferChrome({
  pfx = "sk-", w = 960, h = 640,
  padL = 78, padT = 82, plotW = 804, plotH = 472,
  maxX = 24, maxY = 10, xStep = 4, yStep = 2,
  title = "", subtitle = "", hud = "", hudTone = "neutral",
  showGrid = true,
} = {}) {
  const sx = (x) => padL + (x / maxX) * plotW;
  const sy = (y) => padT + plotH - (y / maxY) * plotH;
  let s = siliconDefs(pfx);
  s += `<rect width="${w}" height="${h}" fill="url(#${pfx}wafer-bg)"/>`;
  // Corner optical registration ticks
  s += `<path d="M20 28V18H30M${w - 20} 28V18H${w - 30}M20 ${h - 28}V${h - 18}H30M${w - 20} ${h - 28}V${h - 18}H${w - 30}" fill="none" stroke="rgba(15,23,42,0.22)" stroke-width="1.2"/>`;

  if (title) {
    s += `<rect x="${padL}" y="30" width="7" height="7" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.28)" stroke-width="0.9"/>`;
    s += `<text x="${padL + 14}" y="37" font-family="${PAL.MONO}" font-size="11" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  }
  if (subtitle) {
    s += `<text x="${padL}" y="61" font-family="${PAL.SANS}" font-size="20" font-weight="800" fill="${PAL.INK}">${subtitle}</text>`;
  }
  if (hud) {
    const hw = Math.max(108, Math.ceil(textW(hud, 6.6)) + 28);
    const hx = padL + plotW - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : (hudTone === "yellow" ? PAL.INK : "#FFFFFF");
    const fg = hudTone === "bad" ? "#FFFFFF" : (hudTone === "yellow" ? PAL.YELLOW : (hudTone === "good" ? PAL.TEAL : PAL.INK));
    const bd = hudTone === "bad" ? PAL.CRIMSON : (hudTone === "yellow" ? PAL.INK : (hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)"));
    s += `<rect x="${hx}" y="22" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#${pfx}tag-sh)"/>`;
    s += `<text x="${hx + hw / 2}" y="40" text-anchor="middle" font-family="${PAL.MONO}" font-size="11" font-weight="700" fill="${fg}">${hud}</text>`;
  }

  if (showGrid) {
    for (let x = 0; x <= maxX; x++) {
      const px = sx(x);
      const maj = x % xStep === 0;
      if (maj || x % 2 === 0) {
        s += `<line x1="${px.toFixed(1)}" y1="${padT}" x2="${px.toFixed(1)}" y2="${padT + plotH}" stroke="${maj ? PAL.GRID : PAL.GRID_SOFT}" stroke-width="1"/>`;
      }
      if (maj) {
        s += `<text x="${px.toFixed(1)}" y="${padT + plotH + 20}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.5" font-weight="600" fill="${PAL.MUTED}">${x}</text>`;
      }
    }
    for (let y = 0; y <= maxY; y++) {
      const py = sy(y);
      const maj = y % yStep === 0;
      if (maj) {
        s += `<line x1="${padL}" y1="${py.toFixed(1)}" x2="${padL + plotW}" y2="${py.toFixed(1)}" stroke="${PAL.GRID}" stroke-width="1"/>`;
        s += `<text x="${padL - 10}" y="${(py + 3.6).toFixed(1)}" text-anchor="end" font-family="${PAL.MONO}" font-size="10.5" font-weight="600" fill="${PAL.MUTED}">${y}</text>`;
      }
    }
    s += `<line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="rgba(15,23,42,0.24)" stroke-width="1.2"/>`;
    s += `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="rgba(15,23,42,0.24)" stroke-width="1.2"/>`;
  }
  return s;
}

export function drawSiliconInternals(x, y, w, h, id, opacity = 0.88) {
  if (opacity <= 0.02 || w < 26 || h < 26) return "";
  const railH = Math.max(5, Math.min(10, h * 0.115));
  const innerTop = y + railH + 5;
  const innerBot = y + h - railH - 5;
  const innerH = Math.max(8, innerBot - innerTop);
  const diffH = Math.max(6, innerH * 0.28);
  const topDiffY = innerTop + 1;
  const botDiffY = innerBot - diffH - 1;
  const pad = 6;
  const ix = x + pad, iw = Math.max(8, w - pad * 2);
  const fingers = id === "C" ? 6 : 4;

  let s = `<g opacity="${(opacity * 0.92).toFixed(3)}" pointer-events="none">`;
  s += `<rect x="${(x + 1.5).toFixed(1)}" y="${(y + 1.5).toFixed(1)}" width="${(w - 3).toFixed(1)}" height="${railH.toFixed(1)}" fill="rgba(20,24,31,0.10)"/>`;
  s += `<rect x="${(x + 1.5).toFixed(1)}" y="${(y + h - railH - 1.5).toFixed(1)}" width="${(w - 3).toFixed(1)}" height="${railH.toFixed(1)}" fill="rgba(20,24,31,0.10)"/>`;
  s += `<rect x="${ix.toFixed(1)}" y="${topDiffY.toFixed(1)}" width="${iw.toFixed(1)}" height="${diffH.toFixed(1)}" fill="rgba(22,94,80,0.12)" stroke="rgba(22,94,80,0.30)" stroke-width="0.75"/>`;
  s += `<rect x="${ix.toFixed(1)}" y="${botDiffY.toFixed(1)}" width="${iw.toFixed(1)}" height="${diffH.toFixed(1)}" fill="rgba(30,80,134,0.12)" stroke="rgba(30,80,134,0.30)" stroke-width="0.75"/>`;
  for (let i = 0; i < fingers; i++) {
    const fx = ix + (iw / (fingers + 1)) * (i + 1);
    s += `<line x1="${fx.toFixed(1)}" y1="${(topDiffY - 2.5).toFixed(1)}" x2="${fx.toFixed(1)}" y2="${(botDiffY + diffH + 2.5).toFixed(1)}" stroke="${PAL.POLY}" stroke-width="1.6" opacity="0.65"/>`;
    if (i < fingers - 1) {
      const cx = fx + (iw / (fingers + 1)) * 0.5;
      s += `<rect x="${(cx - 1.5).toFixed(1)}" y="${(topDiffY + diffH * 0.5 - 1.5).toFixed(1)}" width="3" height="3" fill="#1E232B" opacity="0.78"/>`;
      s += `<rect x="${(cx - 1.5).toFixed(1)}" y="${(botDiffY + diffH * 0.5 - 1.5).toFixed(1)}" width="3" height="3" fill="#1E232B" opacity="0.78"/>`;
    }
  }
  if (h >= 78 && w >= 66) {
    s += `<text x="${(x + 6).toFixed(1)}" y="${(y + railH - 0.5).toFixed(1)}" font-family="${PAL.MONO}" font-size="6.4" font-weight="700" fill="rgba(20,24,31,0.46)">VDD</text>`;
    s += `<text x="${(x + 6).toFixed(1)}" y="${(y + h - 3.5).toFixed(1)}" font-family="${PAL.MONO}" font-size="6.4" font-weight="700" fill="rgba(20,24,31,0.46)">VSS</text>`;
  }
  return s + `</g>`;
}

export function drawSiliconCell({
  pfx = "sk-", id = "A", label, x, y, w, h,
  viol = false, pinned = false, lifted = false,
  coord = "", coordFs = 8.0, coordPadR = 6,
  cmosOpacity = 0.88, badgeSize, strokeW,
  grabMarks = false, grabColor = PAL.INK, attrs = "",
} = {}) {
  const st = viol ? CELL_STYLE.BAD : (CELL_STYLE[id] || CELL_STYLE.C);
  const lipH = Math.min(3.8, Math.max(2.5, h * 0.05));
  const bodyH = Math.max(8, h - lipH);
  const stroke = pinned ? "#B45309" : st.stroke;
  const sw = strokeW || (viol || pinned ? 2 : 1.4);
  const shId = lifted ? `${pfx}drag-sh` : `${pfx}cell-sh`;
  const txt = label != null ? label : id;

  let s = `<g ${attrs}>`;
  s += `<g filter="url(#${shId})"><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.8" fill="${st.lip}"/></g>`;
  s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${bodyH.toFixed(1)}" rx="1.2" fill="url(#${pfx}${st.grad})"/>`;
  s += drawSiliconInternals(x, y, w, bodyH, id, cmosOpacity);
  s += `<line x1="${(x + 1.5).toFixed(1)}" y1="${(y + 1.2).toFixed(1)}" x2="${(x + w - 1.5).toFixed(1)}" y2="${(y + 1.2).toFixed(1)}" stroke="rgba(255,255,255,0.78)" stroke-width="1"/>`;
  s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.8" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`;
  s += `<line x1="${x.toFixed(1)}" y1="${(y + bodyH).toFixed(1)}" x2="${(x + w).toFixed(1)}" y2="${(y + bodyH).toFixed(1)}" stroke="${stroke}" stroke-opacity="0.42" stroke-width="0.9"/>`;

  const cx = x + w / 2, cy = y + bodyH / 2;
  const bs = badgeSize || Math.min(34, Math.max(22, Math.min(w, bodyH) * 0.44));
  const bw = txt.length > 1 ? Math.max(bs, txt.length * 9 + 12) : bs;
  s += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(cy - bs / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bs.toFixed(1)}" rx="2" fill="rgba(255,255,255,0.88)" stroke="${stroke}" stroke-opacity="0.34" stroke-width="1"/>`;
  s += `<text x="${cx.toFixed(1)}" y="${(cy + bs * 0.21).toFixed(1)}" text-anchor="middle" font-family="${PAL.SANS}" font-size="${(txt.length > 2 ? bs * 0.42 : bs * 0.60).toFixed(1)}" font-weight="800" fill="${st.text}">${txt}</text>`;

  if (pinned) {
    s += `<rect x="${(x + 4).toFixed(1)}" y="${(y + 4).toFixed(1)}" width="30" height="13" rx="2" fill="${PAL.INK}"/>`;
    s += `<text x="${(x + 19).toFixed(1)}" y="${(y + 13).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="7.6" font-weight="700" fill="${PAL.YELLOW}">PIN</text>`;
  }
  if (coord && w >= 66) {
    s += `<text x="${(x + w - coordPadR).toFixed(1)}" y="${(y + bodyH - 4.5).toFixed(1)}" text-anchor="end" font-family="${PAL.MONO}" font-size="${coordFs}" font-weight="600" fill="rgba(20,24,31,0.58)">${coord}</text>`;
  }
  if (grabMarks) {
    const m = 6;
    s += `<path d="M${(x - 4).toFixed(1)} ${(y + h - m).toFixed(1)}V${(y + h + 4).toFixed(1)}H${(x + m).toFixed(1)}M${(x + w - m).toFixed(1)} ${(y + h + 4).toFixed(1)}H${(x + w + 4).toFixed(1)}V${(y + h - m).toFixed(1)}M${(x - 4).toFixed(1)} ${(y + m).toFixed(1)}V${(y - 4).toFixed(1)}H${(x + m).toFixed(1)}M${(x + w - m).toFixed(1)} ${(y - 4).toFixed(1)}H${(x + w + 4).toFixed(1)}V${(y + m).toFixed(1)}" fill="none" stroke="${grabColor}" stroke-width="1.4"/>`;
  }
  return s + `</g>`;
}

export function drawM1Wire(pfx, x0, x1, y, label = "", active = true) {
  const bh = 6.2, by = y - bh / 2, bw = Math.max(8, x1 - x0), mid = (x0 + x1) / 2;
  let s = `<g opacity="${active ? "1" : "0.42"}">`;
  s += `<rect x="${x0.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh}" fill="${active ? `url(#${pfx}m1-metal)` : "#94A3B8"}" filter="url(#${pfx}wire-sh)"/>`;
  s += `<line x1="${(x0 + 1).toFixed(1)}" y1="${(by + 1.1).toFixed(1)}" x2="${(x1 - 1).toFixed(1)}" y2="${(by + 1.1).toFixed(1)}" stroke="rgba(255,255,255,0.45)" stroke-width="0.9"/>`;
  for (const vx of [x0, x1]) {
    s += `<rect x="${(vx - 5.5).toFixed(1)}" y="${(y - 5.5).toFixed(1)}" width="11" height="11" rx="1" fill="#161A20" stroke="#475161" stroke-width="1"/>`;
    s += `<rect x="${(vx - 2).toFixed(1)}" y="${(y - 2).toFixed(1)}" width="4" height="4" fill="${active ? PAL.YELLOW : "#E2E8F0"}"/>`;
  }
  if (label) {
    const lw = Math.max(66, Math.ceil(textW(label, 6.0)) + 18);
    s += `<rect x="${(mid - lw / 2).toFixed(1)}" y="${(y - 26).toFixed(1)}" width="${lw}" height="18" rx="2" fill="#FFFFFF" stroke="rgba(20,24,31,0.18)" stroke-width="1" filter="url(#${pfx}tag-sh)"/>`;
    s += `<text x="${mid.toFixed(1)}" y="${(y - 13.8).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9" font-weight="700" fill="${PAL.INK}">${label}</text>`;
  }
  return s + `</g>`;
}

export function drawM1Path(pfx, pts, { color = "#1E232B", dash = "", width = 5.4, viaColor = PAL.YELLOW } = {}) {
  if (!pts.length) return "";
  const d = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  let s = `<g filter="url(#${pfx}wire-sh)">`;
  s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="miter" stroke-linecap="square"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  for (const [vx, vy] of pts) {
    s += `<rect x="${(vx - 5).toFixed(1)}" y="${(vy - 5).toFixed(1)}" width="10" height="10" rx="1" fill="#14161A" stroke="#475161" stroke-width="0.9"/>`;
    s += `<rect x="${(vx - 1.9).toFixed(1)}" y="${(vy - 1.9).toFixed(1)}" width="3.8" height="3.8" fill="${viaColor}"/>`;
  }
  return s + `</g>`;
}

export function drawCaliperH(pfx, x0, x1, y, label, opts = {}) {
  const lx = Math.min(x0, x1), rx = Math.max(x0, x1), mid = (lx + rx) / 2;
  const line = opts.line || PAL.INK;
  const bg = opts.bg || PAL.INK;
  const fg = opts.fg || PAL.YELLOW;
  const border = opts.border || bg;
  const fs = opts.fontSize || 9.8;
  const ph = opts.h || 19;
  const pw = Math.max(48, Math.ceil(textW(label, fs * 0.62)) + 16);
  const py = opts.below ? y + 6 : y - ph - 6;

  let s = `<g pointer-events="none">`;
  s += `<line x1="${lx.toFixed(1)}" y1="${(y - 5.5).toFixed(1)}" x2="${lx.toFixed(1)}" y2="${(y + 5.5).toFixed(1)}" stroke="${line}" stroke-width="1.2"/>`;
  s += `<line x1="${rx.toFixed(1)}" y1="${(y - 5.5).toFixed(1)}" x2="${rx.toFixed(1)}" y2="${(y + 5.5).toFixed(1)}" stroke="${line}" stroke-width="1.2"/>`;
  if (rx - lx > 14) {
    s += `<line x1="${lx.toFixed(1)}" y1="${y.toFixed(1)}" x2="${rx.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${line}" stroke-width="1.25"/>`;
    s += `<path d="M${(lx + 5).toFixed(1)} ${(y - 3).toFixed(1)}L${(lx + 1).toFixed(1)} ${y.toFixed(1)}L${(lx + 5).toFixed(1)} ${(y + 3).toFixed(1)}M${(rx - 5).toFixed(1)} ${(y - 3).toFixed(1)}L${(rx - 1).toFixed(1)} ${y.toFixed(1)}L${(rx - 5).toFixed(1)} ${(y + 3).toFixed(1)}" fill="none" stroke="${line}" stroke-width="1.2"/>`;
  }
  s += `<rect x="${(mid - pw / 2).toFixed(1)}" y="${py.toFixed(1)}" width="${pw}" height="${ph}" rx="2" fill="${bg}" stroke="${border}" stroke-width="1" filter="url(#${pfx}tag-sh)"/>`;
  s += `<text x="${mid.toFixed(1)}" y="${(py + ph * 0.5 + fs * 0.35).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${label}</text>`;
  return s + `</g>`;
}

export function drawCaliperV(pfx, x, y0, y1, label, opts = {}) {
  const ty = Math.min(y0, y1), by = Math.max(y0, y1), mid = (ty + by) / 2;
  const line = opts.line || PAL.INK;
  const bg = opts.bg || "#FFFFFF";
  const fg = opts.fg || PAL.INK;
  const border = opts.border || "rgba(20,24,31,0.22)";
  const fs = opts.fontSize || 9.2;
  const ph = 18;
  const pw = Math.max(46, Math.ceil(textW(label, fs * 0.62)) + 12);
  const px = opts.right ? x + 6 : x - pw / 2;

  let s = `<g pointer-events="none">`;
  s += `<line x1="${(x - 4.5).toFixed(1)}" y1="${ty.toFixed(1)}" x2="${(x + 4.5).toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${line}" stroke-width="1.2"/>`;
  s += `<line x1="${(x - 4.5).toFixed(1)}" y1="${by.toFixed(1)}" x2="${(x + 4.5).toFixed(1)}" y2="${by.toFixed(1)}" stroke="${line}" stroke-width="1.2"/>`;
  s += `<line x1="${x.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${x.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${line}" stroke-width="1.2"/>`;
  s += `<rect x="${px.toFixed(1)}" y="${(mid - ph / 2).toFixed(1)}" width="${pw}" height="${ph}" rx="2" fill="${bg}" stroke="${border}" stroke-width="1" filter="url(#${pfx}tag-sh)"/>`;
  s += `<text x="${(px + pw / 2).toFixed(1)}" y="${(mid + fs * 0.35).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${label}</text>`;
  return s + `</g>`;
}

export function drawGraphNode(pfx, cx, cy, label, { kind = "C", r = 23 } = {}) {
  const map = {
    SRC: { fill: "#FFFFFF", stroke: PAL.SLATE, text: PAL.INK },
    DST: { fill: PAL.INK, stroke: PAL.INK, text: PAL.YELLOW },
    A: { fill: `url(#${pfx}cell-a)`, stroke: PAL.TEAL, text: PAL.TEAL_DEEP },
    B: { fill: `url(#${pfx}cell-b)`, stroke: PAL.COBALT, text: PAL.COBALT_DEEP },
    C: { fill: `url(#${pfx}cell-c)`, stroke: PAL.SLATE, text: PAL.INK },
    BAD: { fill: `url(#${pfx}cell-bad)`, stroke: PAL.CRIMSON, text: PAL.CRIMSON_DEEP },
  };
  const st = map[kind] || map.C;
  return `<g filter="url(#${pfx}cell-sh)">` +
    `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2"/>` +
    `<text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="11" font-weight="700" fill="${st.text}">${label}</text>` +
    `</g>`;
}
