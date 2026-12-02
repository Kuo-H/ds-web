/* ==========================================================================
   共享引擎 — 数学工具、画布封装、绘制辅助
   ========================================================================== */

export const TAU = Math.PI * 2;

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const fmt = (v, d = 3) => {
  if (!isFinite(v)) return "∞";
  const s = v.toFixed(d);
  // 仅当存在小数点时才剥离尾随零（避免把 50 变成 5、100 变成 1）
  if (s.includes(".")) return s.replace(/0+$/, "").replace(/\.$/, "");
  return s;
};

export const fmtInt = v => Math.round(v).toLocaleString("en-US");

/* 调色板：每个实验使用一套语义色 */
export const PAL = {
  amber: "#ffb454",
  cyan: "#54d6ff",
  green: "#7ee2a8",
  red: "#ff6b7a",
  violet: "#b48cff",
  blue: "#5b9dff",
  orange: "#ff8a5c",
  pink: "#ff7eb6",
  lime: "#c3e88d",
  ink: "#dde6f2",
  dim: "#8b98ab",
  faint: "#5b6a80",
  grid: "#1b2431",
};

const PAL_RGB = {};
for (const [k, v] of Object.entries(PAL)) {
  PAL_RGB[k] = v.match(/\w\w/g).map(h => parseInt(h, 16));
}
export const rgba = (name, a) => {
  const [r, g, b] = PAL_RGB[name] || PAL_RGB.ink;
  return `rgba(${r},${g},${b},${a})`;
};

/* 明度调整：amount ∈ [-1,1] */
export function shade(hex, amount) {
  const n = hex.replace("#", "");
  const num = parseInt(n, 16);
  const r = clamp((num >> 16) + Math.round(255 * amount), 0, 255);
  const g = clamp(((num >> 8) & 0xff) + Math.round(255 * amount), 0, 255);
  const b = clamp((num & 0xff) + Math.round(255 * amount), 0, 255);
  return `rgb(${r},${g},${b})`;
}

/* ==========================================================================
   画布封装：自动适配 DPR 与宿主尺寸
   ========================================================================== */
export function makeCanvas(host, opts = {}) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const cssW = opts.cssWidth || "100%";
  const cssH = opts.cssHeight || "100%";
  canvas.style.width = cssW;
  canvas.style.height = cssH;
  if (opts.cls) canvas.className = opts.cls;
  host.appendChild(canvas);

  let w = 0, h = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    opts.onResize && opts.onResize(w, h);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    canvas, ctx,
    get w() { return w; },
    get h() { return h; },
    resize, destroy() { ro.disconnect(); },
  };
}

/* 将逻辑坐标映射到画布并保持正方形比例 */
export function fitRect(w, h, targetW, targetH, pad = 0) {
  const scale = Math.min((targetW - pad * 2) / w, (targetH - pad * 2) / h);
  const dw = w * scale, dh = h * scale;
  return {
    scale,
    ox: (targetW - dw) / 2,
    oy: (targetH - dh) / 2,
  };
}

/* ==========================================================================
   绘制辅助
   ========================================================================== */
export function drawGrid(ctx, w, h, step, color = PAL.grid, labelColor = null) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  for (let x = step; x < w; x += step) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
  for (let y = step; y < h; y += step) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
  ctx.stroke();
  if (labelColor) {
    ctx.fillStyle = labelColor;
    ctx.font = "10px JetBrains Mono, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    for (let x = step; x < w; x += step * 4) ctx.fillText(x / step, x + 3, 3);
    for (let y = step; y < h; y += step * 4) ctx.fillText(y / step, 3, y + 3);
  }
  ctx.restore();
}

export function drawAxes(ctx, w, h, pad, labelColor = PAL.faint) {
  ctx.save();
  ctx.strokeStyle = labelColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, h - pad); ctx.lineTo(w - pad, h - pad);
  ctx.moveTo(pad, h - pad); ctx.lineTo(pad, pad);
  ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* 画一枚 “节点” 圆点 */
export function dot(ctx, x, y, r, color, alpha = 1, glow = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  if (glow > 0) {
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function ring(ctx, x, y, r, color, alpha = 1, lw = 1.5, dashed = false) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  if (dashed) ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function line(ctx, x1, y1, x2, y2, color, alpha = 1, lw = 1.5, dash = null) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, { size = 12, font = "sans", color = PAL.ink, alpha = 1, align = "left", baseline = "alphabetic", mono = false, weight = 400 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${mono ? "JetBrains Mono, monospace" : font === "serif" ? "'Noto Serif SC', serif" : "'Noto Sans SC', sans-serif"}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function panelBg(ctx, x, y, w, h, color = "rgba(21,28,39,.92)", border = "rgba(34,48,67,.9)") {
  ctx.save();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    roundRect(ctx, x, y, w, h, 8);
    ctx.stroke();
  }
  ctx.restore();
}

/* 简易随机数生成器（可复现实验） */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 命中测试：指针坐标 → 画布逻辑坐标 */
export function pointerPos(evt, canvas) {
  const r = canvas.getBoundingClientRect();
  return { x: evt.clientX - r.left, y: evt.clientY - r.top };
}

/* 节流：每帧最多执行一次 */
export function throttleRAF(fn) {
  let queued = false;
  return (...args) => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; fn(...args); });
  };
}
