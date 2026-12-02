/* ==========================================================================
   实验 07 · 神经网络前向传播
   2-3-2 全连接网络：调节输入，观察信号逐层流动
   ========================================================================== */

import { clamp, fmt, PAL, rgba, dot, ring, line, text, drawGrid, panelBg } from "../engine.js";

const ACTS = {
  sigmoid: { name: "Sigmoid", fn: z => 1 / (1 + Math.exp(-z)) },
  tanh: { name: "tanh", fn: z => Math.tanh(z) },
  relu: { name: "ReLU", fn: z => Math.max(0, z) },
};

export default {
  id: "neural-net",
  title: "神经网络前向传播",
  en: "Neural Network Forward Pass",
  section: "dl",
  tags: ["全连接网络", "前向传播", "激活函数"],
  summary: "调节两个输入值，看信号如何加权、激活、逐层流动到输出。",
  hint: `点击 <span class="k">神经元</span> 查看其加权和与激活值 · 拖动 <span class="k">x₁/x₂</span> 看信号变化（脉冲自动流动）`,
  theory: `
    <h3>1 · 神经元</h3>
    <p>每个神经元做两件事：<b>加权求和</b> z = Σ wᵢxᵢ + b，再经过<b>激活函数</b> a = f(z)。权重 w 是"连接强度"，偏置 b 是"阈值"。</p>
    <h3>2 · 前向传播</h3>
    <div class="formula">a⁽¹⁾ = f(W⁽¹⁾x + b⁽¹⁾)<br/>a⁽²⁾ = f(W⁽²⁾a⁽¹⁾ + b⁽²⁾) = ŷ</div>
    <p>信息从输入层开始，一层层向输出层流动 —— 这就是一次"前向传播"。预测 ŷ 就是网络对当前输入的响应。</p>
    <h3>3 · 激活函数的作用</h3>
    <ul>
      <li>没有非线性激活，多层网络等价于单层线性变换；</li>
      <li>Sigmoid 压缩到 (0,1)，tanh 到 (−1,1)，ReLU 截断负数 —— 各有偏置与梯度特性。</li>
    </ul>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>把输入调成两个大数，观察 Sigmoid 网络输出如何被"压平"（饱和）；</li>
      <li>换 ReLU：负输入直接归零，观察哪些路径被"掐断"。</li>
    </ul>
  `,
  code: `
import math

def tanh(z):
    return math.tanh(z)

def sigmoid(z):
    return 1 / (1 + math.exp(-max(-500, min(500, z))))

def forward(x, W1, b1, W2, b2, act=tanh):
    """前向传播：2输入 → 3隐藏 → 2输出"""
    # 隐藏层：z1 = W1 @ x + b1
    h = []
    for i in range(len(b1)):
        z = sum(W1[i][j] * x[j] for j in range(len(x))) + b1[i]
        h.append(act(z))
    # 输出层：z2 = W2 @ h + b2
    y = []
    for i in range(len(b2)):
        z = sum(W2[i][j] * h[j] for j in range(len(h))) + b2[i]
        y.append(act(z))
    return h, y

# ---------- 运行示例 ----------
import random
random.seed(0)
W1 = [[random.gauss(0, 0.8) for _ in range(2)] for _ in range(3)]
b1 = [0.0, 0.0, 0.0]
W2 = [[random.gauss(0, 0.8) for _ in range(3)] for _ in range(2)]
b2 = [0.0, 0.0]

x = [1.0, -0.5]
h, y = forward(x, W1, b1, W2, b2, act=tanh)
print(f"输入:     {x}")
print(f"隐藏层:   {[round(v,4) for v in h]}")
print(f"输出层:   {[round(v,4) for v in y]}")

# 切换激活函数对比
for act_fn, name in [(tanh, "tanh"), (sigmoid, "sigmoid")]:
    h2, y2 = forward(x, W1, b1, W2, b2, act=act_fn)
    print(f"[{name}] 输出={[round(v,4) for v in y2]}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>拖动<b>x₁ / x₂</b>滑块改变输入，网络实时给出新输出；</li>
      <li><b>点击任意神经元</b>，右侧面板显示它的加权和 z、激活值 a 与全部入边权重；</li>
      <li>"信号脉冲"动画<b>始终自动流动</b>（亮点沿连接线逐层前进），无需按播放键 —— 本实验是静态前向传播观察，播放键因此置灰；</li>
      <li>切换激活函数，对比输出分布的变化。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>点击隐藏层每个神经元，抄下它的 z 与 a，手算验证 a = f(z)；</li>
      <li>把 x₁ 拉到 +2 与 −2 两端，观察 tanh 饱和后 a 的变化幅度；</li>
      <li>切换激活函数，看同一输入下输出差异。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>网络就是「加权求和 + 非线性激活」的反复堆叠；输入过大时 tanh/Sigmoid 进入饱和区，导数趋近 0 —— 这正是深层网络梯度消失的根源。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const LAYERS = [
      { n: 2, name: "输入层" },
      { n: 3, name: "隐藏层" },
      { n: 2, name: "输出层" },
    ];
    const actName = "tanh";
    let act = ACTS[actName];
    let x = [1.0, -0.5];
    let W1 = [], b1 = [], W2 = [], b2 = [];
    let selected = null;      // {layer, idx}

    function randNet() {
      const r = () => (Math.random() * 2 - 1) * 0.9;
      W1 = [[r(), r()], [r(), r()], [r(), r()]];
      b1 = [r() * 0.4, r() * 0.4, r() * 0.4];
      W2 = [[r(), r(), r()], [r(), r(), r()]];
      b2 = [r() * 0.4, r() * 0.4];
      selected = null;
    }

    function compute() {
      const h = [0, 0, 0];
      for (let j = 0; j < 3; j++) {
        let z = b1[j];
        for (let i = 0; i < 2; i++) z += W1[j][i] * x[i];
        h[j] = act.fn(z);
      }
      const o = [0, 0];
      for (let k = 0; k < 2; k++) {
        let z = b2[k];
        for (let j = 0; j < 3; j++) z += W2[k][j] * h[j];
        o[k] = act.fn(z);
      }
      return { h, o };
    }

    const api = {
      render: t => draw(t),
    };
    env.controls.bind(api);
    env.controls.setPlayable(false);

    let readoutDirty = true;
    env.params.slider({ key: "x1", label: "输入 x₁", min: -2, max: 2, step: 0.05, value: x[0], onchange: v => { x[0] = v; readoutDirty = true; } });
    env.params.slider({ key: "x2", label: "输入 x₂", min: -2, max: 2, step: 0.05, value: x[1], onchange: v => { x[1] = v; readoutDirty = true; } });
    env.params.select({
      label: "激活函数", value: "tanh",
      options: Object.entries(ACTS).map(([k, v]) => ({ label: v.name, value: k })),
      onchange: v => { act = ACTS[v]; readoutDirty = true; },
    });
    env.params.button([
      { label: "随机权重", onclick: () => randNet(), accent: true },
    ]);

    /* ---- 布局 ---- */
    const nodePos = [];
    function layout() {
      nodePos.length = 0;
      const W = c.w, H = c.h;
      const xs = [W * 0.14, W * 0.5, W * 0.86];
      LAYERS.forEach((L, li) => {
        nodePos[li] = [];
        for (let i = 0; i < L.n; i++) {
          const y = H * (0.22 + (0.56 * i) / Math.max(1, L.n - 1));
          nodePos[li].push({ x: xs[li], y });
        }
      });
    }

    /* ---- 指针：点击神经元 ---- */
    const pos = e => {
      const r = c.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    c.canvas.addEventListener("pointerdown", e => {
      const p = pos(e);
      for (let li = 0; li < 3; li++) {
        for (let i = 0; i < LAYERS[li].n; i++) {
          const n = nodePos[li][i];
          if (n && Math.hypot(p.x - n.x, p.y - n.y) < 20) {
            selected = { layer: li, idx: i };
            drawSelected();
            return;
          }
        }
      }
      selected = null;
      drawSelected();
    });

    function drawSelected() {
      if (!selected) {
        env.readout(`
          <div class="row"><span>提示</span><b>点击画布中的神经元</b></div>
          <div class="row"><span>查看其</span><b class="amber">加权和 z · 激活值 a</b></div>
          <div class="row"><span>与全部</span><b>入边权重</b></div>
          <div class="row"><span>当前激活</span><b class="cyan">${ACTS[actName]?.name || actName}</b></div>
        `);
        return;
      }
      const { layer, idx } = selected;
      const { h, o } = compute();
      if (layer === 0) {
        env.readout(`
          <div class="row"><span>输入层神经元</span><b class="amber">x${idx + 1}</b></div>
          <div class="row"><span>输入值</span><b>${fmt(x[idx], 3)}</b></div>
          <div class="row"><span>说明</span><b>输入层不经加权，直接进入网络</b></div>
        `);
      } else if (layer === 1) {
        env.readout(`
          <div class="row"><span>隐藏层神经元</span><b class="amber">h${idx + 1}</b></div>
          <div class="row"><span>加权和 z</span><b>${fmt(zOfH(idx), 3)}</b></div>
          <div class="row"><span>激活值 a = f(z)</span><b class="cyan">${fmt(h[idx], 3)}</b></div>
          <div class="row"><span>w₁（连 x₁）</span><b>${fmt(W1[idx][0], 3)}</b></div>
          <div class="row"><span>w₂（连 x₂）</span><b>${fmt(W1[idx][1], 3)}</b></div>
          <div class="row"><span>偏置 b</span><b>${fmt(b1[idx], 3)}</b></div>
        `);
      } else {
        env.readout(`
          <div class="row"><span>输出层神经元</span><b class="amber">ŷ${idx + 1}</b></div>
          <div class="row"><span>加权和 z</span><b>${fmt(zOfO(idx), 3)}</b></div>
          <div class="row"><span>激活值 a = f(z)</span><b class="cyan">${fmt(o[idx], 3)}</b></div>
          ${[0, 1, 2].map(j => `<div class="row"><span>w${j + 1}（连 h${j + 1}）</span><b>${fmt(W2[idx][j], 3)}</b></div>`).join("")}
          <div class="row"><span>偏置 b</span><b>${fmt(b2[idx], 3)}</b></div>
        `);
      }
    }

    function zOfH(j) {
      let z = b1[j];
      for (let i = 0; i < 2; i++) z += W1[j][i] * x[i];
      return z;
    }
    function zOfO(k) {
      const { h } = compute();
      let z = b2[k];
      for (let j = 0; j < 3; j++) z += W2[k][j] * h[j];
      return z;
    }

    /* ---- 渲染 ---- */
    function draw(t) {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.5)");
      layout();

      const { h, o } = compute();
      const vals = [x, h, o];

      // 权重线
      const maxW = Math.max(0.3, ...[...W1.flat(), ...W2.flat()].map(Math.abs));
      const edge = (x1, y1, x2, y2, wgt, phase) => {
        const alpha = 0.12 + 0.5 * Math.abs(wgt) / maxW;
        line(ctx, x1, y1, x2, y2, wgt >= 0 ? PAL.cyan : PAL.red, alpha, 1.2);
        if (phase >= 0) {   // 流动亮点
          const px = x1 + (x2 - x1) * phase, py = y1 + (y2 - y1) * phase;
          dot(ctx, px, py, 2.6, wgt >= 0 ? "#aef" : "#faa", 0.9, 8);
        }
      };

      const phase = (t % 2.8);
      const activeLayer = phase < 0.6 ? 0 : phase < 1.6 ? 1 : phase < 2.4 ? 2 : -1;
      const prog = (phase - (activeLayer >= 0 ? [0, 0.6, 1.6][activeLayer] : 0)) / (activeLayer >= 0 ? [0.6, 1.0, 0.8][activeLayer] : 1);

      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 2; i++) {
          const ph = activeLayer === 1 ? clamp(prog, 0, 1) : -1;
          edge(nodePos[0][i].x, nodePos[0][i].y, nodePos[1][j].x, nodePos[1][j].y, W1[j][i], ph);
        }
      }
      for (let k = 0; k < 2; k++) {
        for (let j = 0; j < 3; j++) {
          const ph = activeLayer === 2 ? clamp(prog, 0, 1) : -1;
          edge(nodePos[1][j].x, nodePos[1][j].y, nodePos[2][k].x, nodePos[2][k].y, W2[k][j], ph);
        }
      }

      // 神经元
      LAYERS.forEach((L, li) => {
        const active = li === activeLayer;
        for (let i = 0; i < L.n; i++) {
          const n = nodePos[li][i];
          const v = vals[li][i];
          const isSel = selected && selected.layer === li && selected.idx === i;
          const t1 = clamp((v + 1) / 2, 0, 1);
          const col = li === 0 ? PAL.cyan : li === 1 ? PAL.amber : PAL.green;
          ctx.save();
          ctx.globalAlpha = active ? 0.5 + 0.5 * clamp(prog, 0, 1) : 1;
          dot(ctx, n.x, n.y, 17, col, 0.16, 0);
          ctx.restore();
          ctx.save();
          if (active) { ctx.shadowColor = col; ctx.shadowBlur = 18; }
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.15 + 0.75 * t1;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          ring(ctx, n.x, n.y, 12, isSel ? "#fff" : col, isSel ? 1 : 0.75, isSel ? 2 : 1.4);
          text(ctx, fmt(v, 2), n.x, n.y + 3.5, { size: 10, mono: true, color: "#fff", align: "center", weight: 600 });
          text(ctx, L.name === "输入层" ? `x${i + 1}` : L.name === "隐藏层" ? `h${i + 1}` : `ŷ${i + 1}`, n.x, n.y - 22, { size: 10, mono: true, color: PAL.dim, align: "center" });
        }
        // 层标签
        text(ctx, L.name, nodePos[li][0].x, H - 18, { size: 10.5, mono: true, color: activeLayer === li ? PAL.amber : PAL.faint, align: "center" });
        if (activeLayer === li && activeLayer >= 0) {
          panelBg(ctx, W / 2 - 60, 10, 120, 26);
          text(ctx, `信号流动中… ${Math.round(clamp(prog, 0, 1) * 100)}%`, W / 2, 27, { size: 10, mono: true, color: PAL.amber, align: "center" });
        }
      });

      if (readoutDirty) { drawSelected(); readoutDirty = false; }
    }

    randNet();
  },
};
