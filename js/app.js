/* ==========================================================================
   应用外壳 — 导航、路由、控制台、演示生命周期、动画循环
   ========================================================================== */

import { DEMOS } from "./registry.js";
import { makeCanvas, TAU, rgba, PAL } from "./engine.js";

export const SECTIONS = {
  ml:   { name: "机器学习",   en: "MACHINE LEARNING", color: "var(--ml)" },
  dl:   { name: "深度学习",   en: "DEEP LEARNING",    color: "var(--dl)" },
  algo: { name: "算法可视化", en: "ALGORITHMS",       color: "var(--algo)" },
};

const $ = sel => document.querySelector(sel);
const els = {
  nav: $("#nav"),
  viewHome: $("#view-home"),
  viewDemo: $("#view-demo"),
  host: $("#stage-host"),
  params: $("#params"),
  readout: $("#readout"),
  paramsEmpty: $("#params-empty"),
  crumb: $("#crumb"),
  title: $("#demo-title"),
  tags: $("#demo-tags"),
  hint: $("#stage-hint"),
  label: $("#stage-label"),
  btnPlay: $("#btn-play"),
  btnStep: $("#btn-step"),
  btnReset: $("#btn-reset"),
  speedRange: $("#speed-range"),
  speedOut: $("#speed-out"),
  ctlState: $("#ctl-state"),
  theoryBody: $("#theory-body"),
  tabs: [...document.querySelectorAll(".t-tab")],
  theoryPanel: $("#theory-panel"),
  resizeHandle: $("#theory-resize-handle"),
};

/* ---------------- Python 语法高亮 ---------------- */
function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * 把模板字面量代码拆成行数组，并去除公共前导缩进（类似 textwrap.dedent）。
 * 排序等实验直接传入数组时原样返回。
 */
export function splitLines(src) {
  if (Array.isArray(src)) return src;
  const lines = src.split("\n");
  // 去掉首行空行（模板字面量前导换行产生的）
  if (lines.length > 0 && lines[0].trim() === "") lines.shift();
  // 去掉尾行空行（模板字面量末尾空格+反引号产生的）
  while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();
  // 仅当所有非空行都有相同前导空格时才去除（dedent）；
  // 若第一行无缩进（顶层 def/class），保留所有行的原始缩进
  const nonEmpty = lines.filter(l => l.trim() !== "");
  if (nonEmpty.length === 0) return lines;
  const firstIndent = (nonEmpty[0].match(/^[ \t]+/) || [""])[0].length;
  if (firstIndent === 0) return lines; // 顶层代码，不 trim
  let minIndent = Infinity;
  for (const ln of nonEmpty) {
    const m = ln.match(/^[ \t]+/);
    if (m) minIndent = Math.min(minIndent, m[0].length);
  }
  if (minIndent === Infinity || minIndent === 0) return lines;
  return lines.map(ln => ln.slice(minIndent));
}

const PY_RE = /(\b(?:def|return|for|while|if|elif|else|import|from|as|class|in|not|and|or|True|False|None|break|continue|lambda|with|try|except|finally|pass|yield|global|raise|print|range|len|zip|enumerate|self)\b)|("""[\s\S]*?"""|'''[\s\S]*?'''|"[^"\n]*"|'[^'\n]*')|(#.*$)|(\s+)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()/gm;

export function hlPy(src) {
  let out = "", last = 0, m;
  while ((m = PY_RE.exec(src))) {
    out += esc(src.slice(last, m.index));
    const [all, kw, str, cm, ws, num, fn] = m;
    if (kw !== undefined) out += `<span class="kw">${esc(kw)}</span>`;
    else if (str !== undefined) out += `<span class="str">${esc(str)}</span>`;
    else if (cm !== undefined) out += `<span class="cm">${esc(cm)}</span>`;
    else if (ws !== undefined) out += esc(ws);
    else if (num !== undefined) out += `<span class="num">${esc(num)}</span>`;
    else if (fn !== undefined) out += `<span class="fn">${esc(fn)}</span>`;
    else out += esc(all);
    last = m.index + all.length;
  }
  out += esc(src.slice(last));
  return out;
}

/* ---------------- 运行时状态 ---------------- */
const state = {
  demo: null,        // demo 定义
  api: null,         // demo 返回的 api {update, step, reset, render, destroy}
  playing: false,
  speed: 1,
  last: performance.now(),
  dispose: [],
};

const env = {
  host: els.host,
  secColor: "var(--amber)",
  makeCanvas(opts) { return makeCanvas(els.host, opts); },
  controls: {
    bind(api) { state.api = Object.assign(state.api || {}, api); },
    setPlayable(v) {
      els.btnPlay.style.opacity = v ? "" : ".35";
      els.btnPlay.disabled = !v;
    },
  },
  params: {
    slider(cfg) {
      els.paramsEmpty.classList.add("hidden");
      const wrap = document.createElement("div");
      wrap.className = "param";
      const head = document.createElement("div");
      head.className = "param-head";
      head.innerHTML = `<span class="param-label">${esc(cfg.label)}</span><span class="param-val" id="pv-${cfg.key}">${fmtVal(cfg.value)}</span>`;
      const input = document.createElement("input");
      input.type = "range";
      input.min = cfg.min; input.max = cfg.max; input.step = cfg.step;
      input.value = cfg.value;
      input.addEventListener("input", () => {
        const v = parseFloat(input.value);
        head.querySelector(".param-val").textContent = fmtVal(v, cfg.step);
        cfg.onchange && cfg.onchange(v);
      });
      wrap.appendChild(head);
      wrap.appendChild(input);
      els.params.appendChild(wrap);
      return { set(v) { input.value = v; head.querySelector(".param-val").textContent = fmtVal(v, cfg.step); } };
    },
    button(cfg) {
      els.paramsEmpty.classList.add("hidden");
      const wrap = document.createElement("div");
      wrap.className = "param-row";
      const btns = (Array.isArray(cfg) ? cfg : [cfg]).map(b => {
        const el = document.createElement("button");
        el.className = "pbtn" + (b.accent ? " accent" : "");
        el.textContent = b.label;
        el.addEventListener("click", () => b.onclick && b.onclick());
        wrap.appendChild(el);
        return el;
      });
      els.params.appendChild(wrap);
      return btns.length === 1 ? btns[0] : btns;
    },
    toggle(cfg) {
      els.paramsEmpty.classList.add("hidden");
      const label = document.createElement("label");
      label.className = "toggle-row";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = !!cfg.value;
      input.addEventListener("change", () => cfg.onchange && cfg.onchange(input.checked));
      label.innerHTML = `<span class="tog"></span><span class="tog-label">${esc(cfg.label)}</span>`;
      label.prepend(input);
      els.params.appendChild(label);
      return { set(v) { input.checked = v; }, get() { return input.checked; } };
    },
    select(cfg) {
      els.paramsEmpty.classList.add("hidden");
      const wrap = document.createElement("div");
      wrap.className = "param";
      const head = document.createElement("div");
      head.className = "param-head";
      head.innerHTML = `<span class="param-label">${esc(cfg.label)}</span>`;
      const sel = document.createElement("select");
      sel.className = "psel";
      cfg.options.forEach(o => {
        const opt = document.createElement("option");
        opt.value = o.value !== undefined ? o.value : o;
        opt.textContent = o.label !== undefined ? o.label : o;
        sel.appendChild(opt);
      });
      sel.value = cfg.value;
      sel.addEventListener("change", () => cfg.onchange && cfg.onchange(sel.value));
      wrap.appendChild(head);
      wrap.appendChild(sel);
      els.params.appendChild(wrap);
      return { set(v) { sel.value = v; }, get() { return sel.value; } };
    },
  },
  readout(html) { els.readout.innerHTML = html; },
  theory: {
    _data: null,
    setKnow(html) { if (this._data) this._data.know = html; },
    setHowto(html) { if (this._data) this._data.howto = html; },
    setCode(src, active) {
      if (!this._data) return;
      this._data.code = Array.isArray(src) ? src : splitLines(src);
      this._data.codeActive = active;
      if (currentTab === "code") renderTheory();
    },
  },
  onDestroy(fn) { state.dispose.push(fn); },
};

function fmtVal(v, step) {
  if (step === undefined) return String(Number.isInteger(v) ? v : +v.toFixed(3));
  const d = String(step).split(".")[1] ? String(step).split(".")[1].length : 0;
  return Number(v).toFixed(d);
}

/* ---------------- 导航 ---------------- */
function buildNav() {
  els.nav.innerHTML = "";
  const homeBtn = document.createElement("button");
  homeBtn.className = "nav-item nav-home";
  homeBtn.dataset.route = "home";
  homeBtn.innerHTML = `<span class="dot" style="background:var(--amber)"></span>总览 · 首页`;
  homeBtn.addEventListener("click", () => go("home"));
  els.nav.appendChild(homeBtn);

  for (const [sec, info] of Object.entries(SECTIONS)) {
    const g = document.createElement("div");
    g.className = "nav-group";
    g.dataset.sec = sec;
    g.textContent = info.name;
    els.nav.appendChild(g);
    DEMOS.filter(d => d.section === sec).forEach((d, i) => {
      const b = document.createElement("button");
      b.className = "nav-item";
      b.dataset.route = "demo:" + d.id;
      b.dataset.sec = sec;
      b.innerHTML = `<span class="dot" style="--sec:${info.color}"></span><span>${esc(d.title)}</span><span class="idx">${String(i + 1).padStart(2, "0")}</span>`;
      b.addEventListener("click", () => go("demo:" + d.id));
      els.nav.appendChild(b);
    });
  }

}

function markNav(route) {
  document.querySelectorAll(".nav-item").forEach(b => {
    b.classList.toggle("active", b.dataset.route === route);
  });
}

/* ---------------- 首页 ---------------- */
function buildHome() {
  const hero = document.createElement("div");
  hero.className = "hero";
  hero.innerHTML = `
    <canvas id="hero-canvas"></canvas>
    <div class="hero-inner">
      <div class="hero-kicker">INTERACTIVE VISUAL COURSEWARE · 互动可视化课件</div>
      <h1>让 <span class="accent">机器学习 · 深度学习</span><br/>与算法，变得可见可触</h1>
      <p class="hero-sub">每个知识点都是一场可交互的仿真实验：拖动数据点、调节超参数、单步观察内部机制。从梯度下降到卷积神经网络，从冒泡排序到 A* 寻路 —— 亲手运行每一个算法。</p>
      <div class="hero-stats">
        <div class="hstat"><b>${DEMOS.length}<em>+</em></b><span>互动实验</span></div>
        <div class="hstat"><b>${Object.keys(SECTIONS).length}</b><span>知识模块</span></div>
        <div class="hstat"><b><em>${DEMOS.reduce((s, d) => s + (d.tags ? d.tags.length : 0), 0)}</em></b><span>知识点标签</span></div>
      </div>
    </div>`;
  els.viewHome.appendChild(hero);

  const wrap = document.createElement("div");
  wrap.className = "home-cards";
  let order = 0;

  for (const [sec, info] of Object.entries(SECTIONS)) {
    const list = DEMOS.filter(d => d.section === sec);
    const head = document.createElement("div");
    head.className = "sec-head";
    head.innerHTML = `<h2>${info.name}<span class="sec-tag" style="color:${info.color}">${info.en}</span></h2>
      <div class="sec-line"></div><span class="sec-num">${list.length} EXPERIMENTS</span>`;
    wrap.appendChild(head);
    const cards = document.createElement("div");
    cards.className = "cards";
    list.forEach((d, i) => {
      const c = document.createElement("div");
      c.className = "card";
      c.style.setProperty("--sec", info.color);
      c.style.animationDelay = `${(order++ * 0.05).toFixed(2)}s`;
      c.innerHTML = `
        <div class="card-top">
          <div class="card-mono">${esc(d.title.slice(0, 2))}</div>
          <div class="card-num">${info.en.slice(0, 1)}/${String(i + 1).padStart(2, "0")}</div>
        </div>
        <h3>${esc(d.title)}</h3>
        <p>${esc(d.summary || "")}</p>
        <div class="card-tags">${(d.tags || []).map((t, ti) => `<span class="chip${ti === 0 ? " hot" : ""}">${esc(t)}</span>`).join("")}</div>
        <span class="card-arrow">→ ENTER</span>`;
      c.addEventListener("click", () => go("demo:" + d.id));
      cards.appendChild(c);
    });
    wrap.appendChild(cards);
  }
  els.viewHome.appendChild(wrap);

  // 加载动画：延时触发 .enter
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.querySelectorAll(".card").forEach(c => c.classList.add("enter"));
    });
  });

  initHeroCanvas();
}

let heroStop = null;
function initHeroCanvas() {
  if (heroStop) { heroStop(); heroStop = null; }
  const cv = document.querySelector("#hero-canvas");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const fit = () => {
    const r = cv.parentElement.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  window.addEventListener("resize", fit);
  const N = 34;
  const pts = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .00022, vy: (Math.random() - .5) * .00022 }));
  let raf = 0;
  const draw = () => {
    const W = cv.clientWidth, H = cv.clientHeight;
    ctx.clearRect(0, 0, W, H);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > 1) p.vx *= -1;
      if (p.y < 0 || p.y > 1) p.vy *= -1;
    }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const dx = (pts[i].x - pts[j].x) * W, dy = (pts[i].y - pts[j].y) * H;
      const d2 = dx * dx + dy * dy;
      if (d2 < 140 * 140) {
        ctx.strokeStyle = `rgba(84,214,255,${0.16 * (1 - Math.sqrt(d2) / 140)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pts[i].x * W, pts[i].y * H);
        ctx.lineTo(pts[j].x * W, pts[j].y * H);
        ctx.stroke();
      }
    }
    for (const p of pts) {
      ctx.fillStyle = "rgba(255,180,84,.5)";
      ctx.beginPath();
      ctx.arc(p.x * W, p.y * H, 1.6, 0, TAU);
      ctx.fill();
    }
    raf = requestAnimationFrame(draw);
  };
  draw();
  heroStop = () => { cancelAnimationFrame(raf); window.removeEventListener("resize", fit); };
}

/* ---------------- 演示视图 ---------------- */
let currentTab = "know";

function loadDemo(id) {
  // 清理旧实验
  state.playing = false;
  syncPlayBtn();
  if (state.api && state.api.destroy) { try { state.api.destroy(); } catch (e) { console.error(e); } }
  state.dispose.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
  state.dispose = [];
  state.api = null;
  els.host.innerHTML = "";
  els.params.innerHTML = "";
  els.paramsEmpty.classList.remove("hidden");
  els.readout.innerHTML = "";
  els.theoryBody.innerHTML = "";
  currentTab = "know";
  els.tabs.forEach(t => t.classList.toggle("active", t.dataset.tab === "know"));

  const demo = DEMOS.find(d => d.id === id);
  if (!demo) return go("home");
  state.demo = demo;
  const sec = SECTIONS[demo.section];
  env.secColor = sec.color;

  document.querySelector("#view-home").classList.add("hidden");
  document.querySelector("#view-demo").classList.remove("hidden");
  markNav("demo:" + id);

  els.crumb.innerHTML = `<span class="c-sec" style="color:${sec.color}">${sec.name}</span><span class="c-sep">/</span><span>${esc(demo.title)}</span>`;
  els.title.innerHTML = `${esc(demo.title)} <span class="en">${esc(demo.en || "")}</span>`;
  els.tags.innerHTML = (demo.tags || []).map(t => `<span class="chip hot" style="--sec:${sec.color}">${esc(t)}</span>`).join("");
  els.label.textContent = sec.en.toUpperCase();
  els.hint.innerHTML = demo.hint || "";
  els.ctlState.textContent = "就绪";

  env.theory._data = {
    know: demo.theory || "",
    code: demo.code ? splitLines(demo.code) : [],
    codeActive: -1,
    howto: demo.howto || "",
  };
  renderTheory();

  const ret = demo.create(env);
  if (typeof ret === "function") state.api = { destroy: ret };
  else state.api = state.api || {};

  els.btnStep.classList.toggle("disabled", !state.api.step);
  // 每次加载实验都必须重新判定「播放」能力：
  // 否则上一个不支持播放的实验（如 knn / activations / neural-net）遗留的
  // btnPlay.disabled = true 会一直残留，导致后续所有实验都无法播放。
  env.controls.setPlayable(!!(state.api.update || state.api.advance));
}

function renderTheory() {
  const data = env.theory._data;
  if (!data) return;
  if (currentTab === "know") {
    els.theoryBody.innerHTML = data.know || "<p style='color:var(--ink-faint)'>暂无文字说明。</p>";
  } else if (currentTab === "code") {
    if (Array.isArray(data.code)) {
      els.theoryBody.innerHTML = `<pre class="code">${data.code.map((ln, i) => `<div class="code-line${data.codeActive === i ? " active" : ""}">${hlPy(ln)}</div>`).join("")}</pre>`;
    } else {
      els.theoryBody.innerHTML = `<pre class="code">${data.code || "<span class='cm'># 本实验暂无代码片段</span>"}</pre>`;
    }
  } else {
    els.theoryBody.innerHTML = data.howto || "<p style='color:var(--ink-faint)'>暂无操作指南。</p>";
  }
}

/* ---------------- 控制 ---------------- */
function syncPlayBtn() {
  els.btnPlay.classList.toggle("playing", state.playing);
  els.ctlState.textContent = state.playing ? "运行中" : (state.demo ? "就绪" : "");
  els.ctlState.classList.toggle("run", state.playing);
}

function togglePlay() {
  if (!state.demo) return;
  if (!state.api.update && !state.api.advance) return;
  state.playing = !state.playing;
  syncPlayBtn();
}

function doStep() {
  if (!state.demo) return;
  state.playing = false;
  syncPlayBtn();
  if (state.api.step) state.api.step();
}

function doReset() {
  if (!state.demo) return;
  state.playing = false;
  syncPlayBtn();
  if (state.api.reset) state.api.reset();
}

/* 动画循环 */
function frame(now) {
  const dt = Math.min(0.05, (now - state.last) / 1000) * state.speed;
  state.last = now;
  if (state.api) {
    if (state.playing && state.api.update) state.api.update(dt);
    if (state.api.render) state.api.render(now / 1000);
  }
  requestAnimationFrame(frame);
}

/* ---------------- 路由 ---------------- */
export function go(route) {
  if (route.startsWith("demo:")) {
    const id = route.slice(5);
    history.replaceState(null, "", "#/" + id);
    loadDemo(id);
  } else {
    history.replaceState(null, "", "#/");
    if (state.api && state.api.destroy) { try { state.api.destroy(); } catch (e) {} }
    state.dispose.forEach(fn => { try { fn(); } catch (e) {} });
    state.dispose = [];
    state.api = null;
    state.playing = false;
    syncPlayBtn();
    els.viewDemo.classList.add("hidden");
    els.viewHome.classList.remove("hidden");
    markNav("home");
    initHeroCanvas();
  }
}

function routeFromHash() {
  const h = location.hash.replace(/^#\/?/, "");
  return h ? "demo:" + h : "home";
}

/* ---------------- 启动 ---------------- */
export function init() {
  buildNav();
  buildHome();
  requestAnimationFrame(frame);

  els.btnPlay.addEventListener("click", togglePlay);
  els.btnStep.addEventListener("click", doStep);
  els.btnReset.addEventListener("click", doReset);
  els.speedRange.addEventListener("input", () => {
    const raw = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];
    state.speed = raw[+els.speedRange.value - 1];
    els.speedOut.textContent = state.speed + "×";
  });
  els.tabs.forEach(t => t.addEventListener("click", () => {
    currentTab = t.dataset.tab;
    els.tabs.forEach(x => x.classList.toggle("active", x === t));
    renderTheory();
  }));

  window.addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") return;
    if (els.viewDemo.classList.contains("hidden")) return;
    if (e.code === "Space") { e.preventDefault(); togglePlay(); }
    else if (e.code === "ArrowRight") { e.preventDefault(); doStep(); }
    else if (e.code === "KeyR") { e.preventDefault(); doReset(); }
  });

  window.addEventListener("hashchange", () => {
    const r = routeFromHash();
    if (r.startsWith("demo:") && state.demo && state.demo.id === r.slice(5)) return;
    go(r);
  });

  /* ---------- 知识点区域高度拖拽 ---------- */
  let theoryDragY = null;
  const THEORY_MIN = 120, THEORY_MAX = 72 * window.innerHeight / 100;
  if (els.resizeHandle) {
    els.resizeHandle.addEventListener("mousedown", e => {
      e.preventDefault();
      const rect = els.theoryPanel.getBoundingClientRect();
      theoryDragY = rect.bottom;
      els.resizeHandle.classList.add("active");
      document.body.style.cursor = "ns-resize";
      document.body.style.userSelect = "none";
      const onMove = ev => {
        if (theoryDragY === null) return;
        const newH = Math.min(THEORY_MAX, Math.max(THEORY_MIN, theoryDragY - ev.clientY));
        els.theoryPanel.style.flex = `0 0 ${newH}px`;
      };
      const onUp = () => {
        theoryDragY = null;
        els.resizeHandle.classList.remove("active");
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });
  }

  go(routeFromHash());
}
