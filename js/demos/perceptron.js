/* ==========================================================================
   实验 03 · 感知机与逻辑回归
   线性分类器的两种经典训练：硬决策 vs 概率输出
   ========================================================================== */

import { clamp, rand, randi, fmt, PAL, rgba, dot, ring, line, text, drawGrid, panelBg } from "../engine.js";

export default {
  id: "perceptron",
  title: "感知机与逻辑回归",
  en: "Perceptron & Logistic Regression",
  section: "ml",
  tags: ["分类", "线性模型", "激活函数"],
  summary: "对比感知机的硬阈值更新与逻辑回归的梯度下降，观察决策边界如何被学到。",
  hint: `切换模式对比两种训练方式 · 调节 <span class="k">重叠度</span> 制造难例`,
  theory: `
    <h3>1 · 决策边界</h3>
    <p>线性分类器寻找一条直线把两类分开：<b>z = w₀ + w₁·x + w₂·y</b>，z = 0 即决策边界。</p>
    <h3>2 · 感知机（1957）</h3>
    <p>每次只处理一个<b>错分样本</b>：若 sign(w·x) ≠ y，则向修正方向推一把权重：</p>
    <div class="formula">w ← w + η·y·x　　（仅当 y·(w·x) < 0 时）</div>
    <p>定理（感知机收敛定理）：数据线性可分时，算法保证在有限步内收敛。但它对噪声敏感，且输出是硬 0/1。</p>
    <h3>3 · 逻辑回归</h3>
    <p>把 z 通过 <b>Sigmoid</b> 映射成概率 σ(z) = 1/(1+e⁻ᶻ)，再用交叉熵损失 + 梯度下降训练：</p>
    <div class="formula">w ← w + η·(y − σ(z))·x<br/>L = −[y·log σ + (1−y)·log(1−σ)]</div>
    <p>输出是概率而非标签，天然支持不确定性表达；在不可分数据上更稳健。</p>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>重叠度调大后，感知机边界会不停抖动（永远无法全对）；</li>
      <li>逻辑回归则稳定停在"概率等值线"的平衡位置。</li>
    </ul>
  `,
  code: `
import math

def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

def perceptron(X, y, lr=0.1, epochs=10):
    """感知机：仅在错分样本上更新权重"""
    dim = len(X[0])
    w = [0.0] * dim
    for epoch in range(epochs):
        mistakes = 0
        for x, yi in zip(X, y):
            if yi * dot(w, x) <= 0:      # 错分条件
                w = [w[j] + lr * yi * x[j] for j in range(dim)]
                mistakes += 1
        if mistakes == 0:
            print(f"第 {epoch} 轮：全部正确，提前停止")
            break
    return w

def sigmoid(z):
    return 1 / (1 + math.exp(-max(-500, min(500, z))))

def logistic_regression(X, y, lr=0.1, epochs=100):
    """逻辑回归：全体样本梯度下降，输出概率"""
    dim = len(X[0])
    w = [0.0] * dim
    for epoch in range(epochs):
        total_loss = 0.0
        for x, yi in zip(X, y):
            z = dot(w, x)
            p = sigmoid(z)
            total_loss += yi * math.log(p) + (1 - yi) * math.log(1 - p)
            for j in range(dim):
                w[j] += lr * (yi - p) * x[j]
        if epoch % 20 == 0:
            correct = sum(1 for x, yi in zip(X, y)
                         if (sigmoid(dot(w, x)) >= 0.5) == (yi == 1))
            print(f"epoch {epoch:>3d}  acc={correct/len(X):.0%}")
    return w

# ---------- 运行示例（二维分类）----------
import random
random.seed(0)
X = [(random.gauss(0, 1), random.gauss(0, 1)) for _ in range(60)]
y = [1 if x[0] + x[1] > 0 else 0 for x in X]

w_perp = perceptron(X, y, lr=0.1, epochs=10)
w_log  = logistic_regression(X, y, lr=0.5, epochs=100)
print(f"感知机权重: {w_perp}")
print(f"逻辑回归权重: {w_log}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>用<b>模式</b>下拉框在"感知机 / 逻辑回归"间切换，对比学习过程；</li>
      <li>调节<b>数据重叠度</b>制造越来越难分的两类数据；</li>
      <li>按 <b>空格</b> 播放训练，按 <b>→</b> 单步执行一轮更新；</li>
      <li>点击"生成数据"换一批点，"重置权重"重新训练。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>把「重叠度」调到最小，两种模式是否都能把训练误差降到 0？</li>
      <li>把重叠度调到最大再各训练一次，比较准确率与损失的稳定性；</li>
      <li>记录感知机在不可分数据上准确率是否持续来回跳动。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>感知机只在<b>线性可分</b>时保证收敛，数据重叠时边界会一直震荡；逻辑回归优化的是光滑的交叉熵，输出概率、边界更稳定。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const PAD = 44;
    let mode = "logistic";
    let sigma = 0.05;
    let lr = 0.5;
    let pts = genData();
    let w = [0, 0, 0];           // w0(bias), w1, w2
    let epoch = 0;
    let acc = 0;
    let loss = 0;

    function genData() {
      const arr = [];
      for (let i = 0; i < 30; i++) {
        arr.push({ x: clamp(0.32 + rand(-sigma, sigma), 0.02, 0.98), y: clamp(0.32 + rand(-sigma, sigma), 0.02, 0.98), yl: 1 });
        arr.push({ x: clamp(0.68 + rand(-sigma, sigma), 0.02, 0.98), y: clamp(0.68 + rand(-sigma, sigma), 0.02, 0.98), yl: -1 });
      }
      return arr;
    }

    function zOf(p) { return w[0] + w[1] * p.x + w[2] * p.y; }
    function sigmoid(z) { return 1 / (1 + Math.exp(-z)); }

    function errors() {
      let n = 0;
      for (const p of pts) {
        if (mode === "perceptron") { if (p.yl * zOf(p) <= 0) n++; }
        else { const pred = sigmoid(zOf(p)) > 0.5 ? 1 : -1; if (pred !== p.yl) n++; }
      }
      return n;
    }

    function oneTick() {
      epoch++;
      if (mode === "perceptron") {
        // 随机顺序扫描，错分即更新
        const order = shuffleIdx(pts.length);
        for (const i of order) {
          const p = pts[i];
          if (p.yl * zOf(p) <= 0) {
            w[0] += lr * p.yl;
            w[1] += lr * p.yl * p.x;
            w[2] += lr * p.yl * p.y;
          }
        }
      } else {
        // 逻辑回归：批量梯度上升
        let g0 = 0, g1 = 0, g2 = 0;
        for (const p of pts) {
          const yb = p.yl === 1 ? 1 : 0;
          const e = yb - sigmoid(zOf(p));
          g0 += e; g1 += e * p.x; g2 += e * p.y;
        }
        const k = lr / pts.length;
        w[0] += k * g0; w[1] += k * g1; w[2] += k * g2;
      }
      loss = mode === "logistic"
        ? -pts.reduce((s, p) => { const yb = p.yl === 1 ? 1 : 0; const s0 = sigmoid(zOf(p)); return s + yb * Math.log(s0 + 1e-9) + (1 - yb) * Math.log(1 - s0 + 1e-9); }, 0) / pts.length
        : errors() / pts.length;
    }

    function shuffleIdx(n) {
      const a = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) { const j = randi(0, i); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }

    const api = {
      update(dt) {
        acc += dt;
        const period = mode === "perceptron" ? 0.14 : 0.07;
        if (acc >= period) { acc = 0; oneTick(); }
      },
      step() { oneTick(); },
      render() { draw(); },
      reset() { w = [0, 0, 0]; epoch = 0; acc = 0; loss = 0; },
    };
    env.controls.bind(api);

    env.params.select({
      label: "训练模式", value: mode,
      options: [{ label: "感知机（硬分类）", value: "perceptron" }, { label: "逻辑回归（概率）", value: "logistic" }],
      onchange: v => { mode = v; api.reset(); },
    });
    env.params.slider({ key: "lr", label: "学习率 η", min: 0.05, max: 1.5, step: 0.05, value: lr, onchange: v => { lr = v; } });
    env.params.slider({
      key: "sig", label: "数据重叠度", min: 0.02, max: 0.16, step: 0.01, value: sigma,
      onchange: v => { sigma = v; pts = genData(); api.reset(); },
    });
    env.params.button([
      { label: "生成数据", onclick: () => { pts = genData(); api.reset(); } },
      { label: "重置权重", onclick: () => api.reset(), accent: true },
    ]);

    /* ---- 渲染 ---- */
    const toScreen = (x, y) => ({ x: PAD + x * (c.w - 2 * PAD), y: PAD + (1 - y) * (c.h - 2 * PAD) });

    function boundaryY(x) {
      if (Math.abs(w[2]) < 1e-9) return null;
      return -(w[0] + w[1] * x) / w[2];
    }

    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.55)");

      // 逻辑回归：概率等值线
      if (mode === "logistic" && Math.abs(w[2]) > 1e-9) {
        for (const pv of [0.2, 0.35, 0.5, 0.65, 0.8]) {
          const z = Math.log(pv / (1 - pv));
          const y0 = -(w[0] + z + w[1] * 0) / w[2];
          const y1 = -(w[0] + z + w[1] * 1) / w[2];
          const a = toScreen(0, y0), b = toScreen(1, y1);
          line(ctx, a.x, a.y, b.x, b.y, PAL.amber, pv === 0.5 ? 0.85 : 0.22, pv === 0.5 ? 2.2 : 1.2, pv === 0.5 ? null : [5, 5]);
        }
      }

      // 感知机：硬边界
      if (mode === "perceptron") {
        const y0 = boundaryY(0), y1 = boundaryY(1);
        if (y0 !== null) {
          const a = toScreen(0, y0), b = toScreen(1, y1);
          line(ctx, a.x, a.y, b.x, b.y, PAL.amber, 0.9, 2.4);
        }
      }

      // 数据点
      for (const p of pts) {
        const s = toScreen(p.x, p.y);
        const col = p.yl === 1 ? PAL.cyan : PAL.red;
        const wrong = p.yl * zOf(p) < 0;
        dot(ctx, s.x, s.y, 4.4, col, wrong ? 0.5 : 0.95, wrong ? 0 : 5);
        if (wrong) ring(ctx, s.x, s.y, 6.5, PAL.red, 0.75, 1.4);
      }

      drawStatus(W, H);
    }

    function drawStatus(W, H) {
      const iw = 200, ih = mode === "logistic" ? 78 : 62;
      const ix = W - iw - 12, iy = 12;
      panelBg(ctx, ix, iy, iw, ih);
      text(ctx, mode === "perceptron" ? "PERCEPTRON" : "LOGISTIC REGRESSION", ix + 8, iy + 14, { size: 9, mono: true, color: PAL.faint });
      text(ctx, `轮次 ${epoch}`, ix + 8, iy + 31, { size: 11, mono: true, color: PAL.amber });
      const err = errors();
      text(ctx, `错分 ${err} / ${pts.length}`, ix + 8, iy + 48, { size: 11, mono: true, color: err === 0 ? PAL.green : PAL.ink });
      if (mode === "logistic") text(ctx, `损失 ${fmt(loss, 4)}`, ix + 8, iy + 65, { size: 10, mono: true, color: PAL.ink });
    }

    function drawReadout() {
      const err = errors();
      env.readout(`
        <div class="row"><span>训练模式</span><b class="cyan">${mode === "perceptron" ? "感知机" : "逻辑回归"}</b></div>
        <div class="row"><span>训练轮次</span><b class="amber">${epoch}</b></div>
        <div class="row"><span>错分样本</span><b class="${err === 0 ? "green" : "red"}">${err} / ${pts.length}</b></div>
        <div class="row"><span>准确率</span><b>${fmt((1 - err / pts.length) * 100, 1)}%</b></div>
        <div class="row"><span>w₀（偏置）</span><b>${fmt(w[0], 3)}</b></div>
        <div class="row"><span>w₁（x 权重）</span><b>${fmt(w[1], 3)}</b></div>
        <div class="row"><span>w₂（y 权重）</span><b>${fmt(w[2], 3)}</b></div>
        ${mode === "logistic" ? `<div class="row"><span>交叉熵损失</span><b>${fmt(loss, 4)}</b></div>` : ""}
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 250);
    env.onDestroy(() => clearInterval(rt));
  },
};
