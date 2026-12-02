/* ==========================================================================
   实验 06 · 支持向量机（SVM）
   软间隔铰链损失 + 梯度下降，观察支持向量与最大间隔
   ========================================================================== */

import { clamp, rand, fmt, PAL, rgba, dot, ring, line, text, drawGrid, panelBg } from "../engine.js";

export default {
  id: "svm",
  title: "支持向量机 SVM",
  en: "Support Vector Machine",
  section: "ml",
  tags: ["分类", "最大间隔", "核方法"],
  summary: "训练软间隔 SVM，观察支持向量如何撑起决策边界；切换环形数据看核技巧的威力。",
  hint: `切换 <span class="k">核函数</span> 对比线性与多项式核 · 调节 <span class="k">C</span>`,
  theory: `
    <h3>1 · 最大间隔思想</h3>
    <p>SVM 不只找一条分界线，而是找<b>间隔（margin）最大</b>的那条：边界到两侧最近样本（<b>支持向量</b>）的距离最大，泛化能力最强。</p>
    <h3>2 · 软间隔与铰链损失</h3>
    <div class="formula">min ½‖w‖² + C·Σᵢ max(0, 1 − yᵢ(w·xᵢ + b))</div>
    <p><b>铰链损失</b>对"在间隔带内或分错"的样本惩罚；<b>C</b> 是正则化强度：C 大 → 尽量不犯错（可能过拟合），C 小 → 更看重间隔（更平滑）。</p>
    <h3>3 · 核技巧</h3>
    <p>线性不可分时，把数据映射到高维：多项式核 φ(x,y) = (x, y, x², y², √2·xy)。在特征空间仍做线性分类，回到原空间就得到<b>非线性边界</b>。</p>
    <div class="formula">边界：w·φ(x) + b = 0</div>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>环形数据下线性核无法分开，多项式核（2 阶）能完美画圆；</li>
      <li>调大 C：边界被个别离群点"拽走"，间隔变小。</li>
    </ul>
  `,
  code: `
import math

def phi2(x, y):
    """多项式核（2阶）映射：(x, y) -> [x, y, x², y², √2·xy]"""
    return [x, y, x*x, y*y, math.sqrt(2)*x*y]

def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

def svm_hinge(X, y, C=1.0, lr=0.01, epochs=200):
    """带铰链损失的 SVM（梯度下降法）"""
    dim = len(X[0])
    w = [0.0] * dim
    b = 0.0
    for epoch in range(epochs):
        for x, yi in zip(X, y):
            z = dot(w, x) + b
            if yi * z < 1:                       # 间隔内或错分
                w = [w[j] - lr * (w[j] - C * yi * x[j]) for j in range(dim)]
                b -= lr * (-C * yi)
            else:
                w = [w[j] - lr * w[j] for j in range(dim)]
    return w, b

# ---------- 运行示例（线性可分 XOR）----------
X = [[0,0],[0,1],[1,0],[1,1]]
y = [-1, 1, 1, -1]
w, b = svm_hinge(X, y, C=1.0, lr=0.01, epochs=200)
scores = [dot(w, x) + b for x in X]
margins = [yi * s for yi, s in zip(y, scores)]
print(f"权重 w = {w}")
print(f"偏置 b = {b:.3f}")
print(f"函数间隔 y·(w·x+b) = {[round(m,3) for m in margins]}")
print(f"全部 > 1 ? {all(m > 1 for m in margins)}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>按 <b>空格</b> 播放训练，观察边界旋转、间隔带收缩；</li>
      <li>切换<b>核函数</b>：先点"环形数据"，再对比线性核与多项式核；</li>
      <li>调节 <b>C</b> 后重新训练，观察支持向量数量与间隔宽度变化；</li>
      <li>支持向量以<b>白色描边</b>高亮。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>把 C 分别设为 <b>0.2</b> 与 <b>8</b> 各训练到稳定，比较「间隔宽度」和「支持向量数」；</li>
      <li>点「环形数据」，先用线性核训练（应当失败），再切多项式核对比；</li>
      <li>观察远离边界的点被移动时，边界是否几乎不动。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>只有落在间隔带上的<b>支持向量</b>决定边界，远处样本无影响；C 越大越不容忍错分（间隔窄、支持向量少）；核函数把线性不可分的数据映射到高维后再线性分开。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const PAD = 40;
    const S2 = Math.sqrt(2);
    let dataset = "gauss";
    let sigma = 0.06;
    let C = 2.0;
    let kernel = "linear";
    let pts = genData();
    let w = [1, -1], b = 0;        // 线性: [wx, wy]; 多项式: [wx, wy, wx2, wy2, wxy]
    let epoch = 0;
    let acc = 0;
    let regionDirty = true;

    function genData() {
      const arr = [];
      if (dataset === "gauss") {
        for (let i = 0; i < 30; i++) {
          arr.push({ x: clamp(0.32 + rand(-sigma, sigma), 0.02, 0.98), y: clamp(0.32 + rand(-sigma, sigma), 0.02, 0.98), yl: 1 });
          arr.push({ x: clamp(0.68 + rand(-sigma, sigma), 0.02, 0.98), y: clamp(0.68 + rand(-sigma, sigma), 0.02, 0.98), yl: -1 });
        }
      } else {
        for (let i = 0; i < 34; i++) {
          const ang = rand(0, Math.PI * 2), r = rand(0.02, 0.2);
          arr.push({ x: clamp(0.5 + r * Math.cos(ang), 0.02, 0.98), y: clamp(0.5 + r * Math.sin(ang), 0.02, 0.98), yl: 1 });
          const r2 = rand(0.3, 0.46);
          arr.push({ x: clamp(0.5 + r2 * Math.cos(ang + rand(-0.3, 0.3)), 0.02, 0.98), y: clamp(0.5 + r2 * Math.sin(ang + rand(-0.3, 0.3)), 0.02, 0.98), yl: -1 });
        }
      }
      return arr;
    }

    function phi(x, y) {
      return kernel === "linear" ? [x, y] : [x, y, x * x, y * y, S2 * x * y];
    }
    function zOf(p) {
      const f = phi(p.x, p.y);
      let s = b;
      for (let i = 0; i < f.length; i++) s += w[i] * f[i];
      return s;
    }

    /* 次梯度下降（Pegasos 形式）。
       原实现把正则项写成 w -= 0.06*w，且对每个样本都施加一次，
       一轮 60 个样本相当于把 w 乘上 0.94^60 ≈ 0.024，
       w 永远无法增长到把样本推出间隔带；此时全部样本都在间隔内，
       正负类对 b 的更新精确抵消，b 被锁死在 0，模型永久停在 50% 准确率。
       正确做法：正则强度取 λ = 1/(C·n)，使 C 越大 → 正则越弱 → 间隔越窄。 */
    function trainStep() {
      epoch++;
      const eta = 0.06;
      const lam = 1 / (C * pts.length);
      for (const p of pts) {
        const f = phi(p.x, p.y);
        const z = zOf(p);
        for (let i = 0; i < w.length; i++) w[i] -= eta * lam * w[i];
        if (p.yl * z < 1) {
          for (let i = 0; i < w.length; i++) w[i] += eta * p.yl * f[i];
          b += eta * p.yl;
        }
      }
      regionDirty = true;
    }

    function svCount() {
      let n = 0;
      for (const p of pts) if (Math.abs(zOf(p)) <= 1.001) n++;
      return n;
    }
    function accuracy() {
      let ok = 0;
      for (const p of pts) if (p.yl * zOf(p) > 0) ok++;
      return ok / pts.length;
    }

    const api = {
      update(dt) {
        acc += dt;
        if (acc >= 0.09) { acc = 0; trainStep(); }
      },
      step() { trainStep(); },
      render() { draw(); },
      reset() {
        w = kernel === "linear" ? [1, -1] : [1, -1, 0, 0, 0];
        b = 0; epoch = 0; regionDirty = true;
      },
    };
    env.controls.bind(api);

    env.params.select({
      label: "核函数", value: "linear",
      options: [{ label: "线性核", value: "linear" }, { label: "多项式核（2 阶）", value: "poly" }],
      onchange: v => { kernel = v; api.reset(); },
    });
    env.params.slider({
      key: "c", label: "正则化 C（软间隔）", min: 0.2, max: 8, step: 0.2, value: C,
      onchange: v => { C = v; api.reset(); },
    });
    env.params.button([
      { label: "高斯数据", onclick: () => { dataset = "gauss"; pts = genData(); api.reset(); } },
      { label: "环形数据", onclick: () => { dataset = "ring"; pts = genData(); api.reset(); }, accent: true },
      { label: "重置权重", onclick: () => api.reset() },
    ]);

    /* ---- 渲染 ---- */
    const toScreen = (x, y) => ({ x: PAD + x * (c.w - 2 * PAD), y: PAD + (1 - y) * (c.h - 2 * PAD) });

    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.55)");

      // 决策区域（多项式核）
      if (kernel === "poly") {
        const dim = 42;
        const cw = (W - 2 * PAD) / dim, ch = (H - 2 * PAD) / dim;
        for (let gy = 0; gy < dim; gy++) {
          for (let gx = 0; gx < dim; gx++) {
            const x = (gx + 0.5) / dim, y = 1 - (gy + 0.5) / dim;
            const f = phi(x, y);
            let s = b;
            for (let i = 0; i < f.length; i++) s += w[i] * f[i];
            ctx.fillStyle = s > 0 ? "rgba(84,214,255,.10)" : "rgba(255,107,122,.10)";
            ctx.fillRect(PAD + gx * cw, PAD + gy * ch, cw + 0.5, ch + 0.5);
          }
        }
        // 边界等值线
        const steps = 60;
        ctx.strokeStyle = "rgba(255,255,255,.5)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        let prev = null;
        for (let i = 0; i <= steps; i++) {
          const x = i / steps;
          // 用水平扫描找 z=0 的 y（二分）
          const zf = yy => { const f = phi(x, yy); let s = b; for (let j = 0; j < f.length; j++) s += w[j] * f[j]; return s; };
          let lo = 0, hi = 1;
          if (zf(lo) * zf(hi) > 0) { if (prev) { ctx.moveTo(prev.x, prev.y); prev = null; } continue; }
          for (let it = 0; it < 24; it++) { const mid = (lo + hi) / 2; if (zf(mid) > 0) lo = mid; else hi = mid; }
          const yv = (lo + hi) / 2;
          const s = toScreen(x, yv);
          if (prev) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y);
          prev = s;
        }
        ctx.stroke();
      }

      // 线性：边界 + 间隔带
      if (kernel === "linear") {
        const wNorm = Math.hypot(w[0], w[1]);
        const drawLine = (off, col, alpha, lw, dash) => {
          if (Math.abs(w[1]) < 1e-9) return;
          const y0 = -(w[0] * 0 + b + off) / w[1];
          const y1 = -(w[0] * 1 + b + off) / w[1];
          const a = toScreen(0, y0), bb = toScreen(1, y1);
          line(ctx, a.x, a.y, bb.x, bb.y, col, alpha, lw, dash);
        };
        if (wNorm > 1e-6) {
          drawLine(1, PAL.amber, 0.25, 1.4, [6, 5]);
          drawLine(-1, PAL.amber, 0.25, 1.4, [6, 5]);
        }
        drawLine(0, PAL.amber, 1, 2.4, null);
      }

      // 点
      for (const p of pts) {
        const s = toScreen(p.x, p.y);
        const z = zOf(p);
        const isSV = Math.abs(z) <= 1.001;
        const wrong = p.yl * z < 0;
        const col = p.yl === 1 ? PAL.cyan : PAL.red;
        dot(ctx, s.x, s.y, 4.2, col, wrong ? 0.45 : 0.95, isSV ? 0 : 4);
        if (isSV) ring(ctx, s.x, s.y, 7, "#fff", wrong ? 0.8 : 0.6, 1.5);
        if (wrong) ring(ctx, s.x, s.y, 7, PAL.red, 0.9, 1.3);
      }

      drawStatus(W, H);
    }

    function drawStatus(W, H) {
      const iw = 200, ih = 62;
      const ix = W - iw - 12, iy = 12;
      panelBg(ctx, ix, iy, iw, ih);
      text(ctx, "SOFT-MARGIN SVM", ix + 8, iy + 14, { size: 9, mono: true, color: PAL.faint });
      const wNorm = Math.hypot(...w.slice(0, 2));
      const margin = wNorm > 1e-6 ? 2 / wNorm : 0;
      text(ctx, `轮次 ${epoch} · 支持向量 ${svCount()}`, ix + 8, iy + 31, { size: 10.5, mono: true, color: PAL.amber });
      text(ctx, `间隔 ${fmt(margin, 2)} · 准确率 ${fmt(accuracy() * 100, 0)}%`, ix + 8, iy + 48, { size: 10.5, mono: true, color: PAL.green });
    }

    function drawReadout() {
      const wNorm = Math.hypot(...w.slice(0, 2));
      const margin = wNorm > 1e-6 ? 2 / wNorm : 0;
      env.readout(`
        <div class="row"><span>训练轮次</span><b class="amber">${epoch}</b></div>
        <div class="row"><span>间隔宽度 2/‖w‖</span><b class="cyan">${fmt(margin, 3)}</b></div>
        <div class="row"><span>支持向量数</span><b>${svCount()} / ${pts.length}</b></div>
        <div class="row"><span>准确率</span><b class="${accuracy() === 1 ? "green" : "red"}">${fmt(accuracy() * 100, 1)}%</b></div>
        <div class="row"><span>‖w‖</span><b>${fmt(wNorm, 3)}</b></div>
        <div class="row"><span>偏置 b</span><b>${fmt(b, 3)}</b></div>
        <div class="row"><span>正则化 C</span><b>${fmt(C, 1)}</b></div>
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 250);
    env.onDestroy(() => clearInterval(rt));

    api.reset();
  },
};
