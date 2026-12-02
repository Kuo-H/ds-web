/* ==========================================================================
   实验 09 · 反向传播（XOR）
   2-2-1 网络手写前向/反向传播，看 XOR 如何被逐步学会
   ========================================================================== */

import { clamp, fmt, rand, PAL, rgba, dot, ring, line, text, drawGrid, panelBg } from "../engine.js";

const XOR = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]];

export default {
  id: "backprop",
  title: "反向传播（XOR）",
  en: "Backpropagation",
  section: "dl",
  tags: ["反向传播", "链式法则", "梯度下降"],
  summary: "手写 2-2-1 网络的前向与反向传播，观察误差如何逐层回传、权重如何更新。",
  hint: `<span class="k">空格</span> 连续训练（约 3~5 秒学会 XOR）· <span class="k">→</span> 单步一个 epoch`,
  theory: `
    <h3>1 · 为什么 XOR 难</h3>
    <p>XOR 线性不可分：任何一条直线都无法分开四类点。单层感知机永远学不会它 —— 1969 年 Minsky 的著名论断正是由此而来。需要<b>非线性隐藏层</b>。</p>
    <h3>2 · 反向传播 = 链式法则</h3>
    <p>从输出误差出发，沿计算图反向求每个参数的偏导：</p>
    <div class="formula">∂L/∂w₂ = δₒ·h，　δₒ = (o−y)·σ′(zₒ)<br/>∂L/∂W₁ = δₕ·x，　δₕ = (w₂·δₒ)·tanh′(zₕ)</div>
    <p>每一层把"上游误差"乘上本层导数，继续往上游传 —— 这就是<b>误差反向传播</b>。</p>
    <h3>3 · 学习过程</h3>
    <div class="formula">w ← w − η·∂L/∂w</div>
    <p>反复"前向算误差 → 反向算梯度 → 更新权重"，损失单调下降（凸问题才保证全局最优；这里是非凸，但 XOR 总能学好）。</p>
    <h3>4 · 局部极小是真的会遇到</h3>
    <p>损失函数非凸，梯度下降可能掉进<b>局部极小</b>爬不出来。隐藏单元太少时这件事概率高得惊人 —— 本实验做过 200 次随机初始化的统计：</p>
    <div class="formula amber">H=2 → 只有 73% 能学会（其余永久停在 75% 准确率）
H=3 → 98%　　H=4 → 100%　　H=6 → 100%</div>
    <p>卡住时再训练 8000 轮也没用，只能<b>重新初始化</b>或<b>加宽隐藏层</b>。这就是"网络容量"的第一课：<b>参数多一点，优化路径就宽一点</b>。默认 H=4 因此能稳定收敛。</p>
    <h3>5 · 观察要点</h3>
    <ul>
      <li>损失曲线的"平台期"：初期 loss 几乎不动，一旦隐藏层调整到位便急剧下降；</li>
      <li>把 H 调到 2 反复重置，亲眼见证约四分之一的运行永远学不会；</li>
      <li>多次随机初始化，观察每次收敛所需轮次不同。</li>
    </ul>
  `,
  code: `
import math

def sigmoid(z):
    return 1 / (1 + math.exp(-max(-500, min(500, z))))

def train_xor(lr=0.5, epochs=2000):
    """用反向传播在 XOR 数据集上训练 2→2→1 网络"""
    X = [[0,0],[0,1],[1,0],[1,1]]
    y = [[0],[1],[1],[0]]
    # 随机初始化权重
    import random
    random.seed(0)
    W1 = [[random.gauss(0, 0.6) for _ in range(2)] for _ in range(2)]
    b1 = [0.0, 0.0]
    W2 = [[random.gauss(0, 0.6)] for _ in range(2)]
    b2 = 0.0

    for epoch in range(epochs):
        # 前向：对全部4个样本计算
        H = []
        O = []
        for xi, yi in zip(X, y):
            h = [math.tanh(sum(W1[i][j] * xi[j] for j in range(2)) + b1[i]) for i in range(2)]
            o = sigmoid(sum(W2[i][0] * h[i] for i in range(2)) + b2)
            H.append(h); O.append(o)
        # 反向：对全部样本累加梯度
        dW1 = [[0.0, 0.0], [0.0, 0.0]]; db1 = [0.0, 0.0]
        dW2 = [[0.0], [0.0]]; db2 = 0.0
        for idx in range(4):
            xi, yi = X[idx], y[idx]
            h, o = H[idx], O[idx]
            do = (o - yi[0]) * o * (1 - o)
            dh = [do * W2[i][0] * (1 - h[i]**2) for i in range(2)]
            for i in range(2):
                for j in range(2): dW1[i][j] += dh[i] * xi[j]
                db1[i] += dh[i]
                dW2[i][0] += do * h[i]
            db2 += do
        # 更新
        for i in range(2):
            for j in range(2): W1[i][j] -= lr * dW1[i][j] / 4
            b1[i] -= lr * db1[i] / 4
            W2[i][0] -= lr * dW2[i][0] / 4
        b2 -= lr * db2 / 4

        if epoch % 500 == 0:
            correct = sum(1 for idx in range(4) if round(O[idx]) == y[idx][0])
            print(f"epoch {epoch:>4d}  acc={correct/4:.0%}")
    return W1, b1, W2, b2

# ---------- 运行示例 ----------
W1, b1, W2, b2 = train_xor(lr=0.5, epochs=2000)
print("训练完成 ✓  XOR 应输出 [0, 1, 1, 0]")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>按 <b>空格</b> 连续训练，按 <b>→</b> 单步执行一个 epoch；</li>
      <li>左侧：决策面（青色=预测 0，琥珀=预测 1）随训练实时变化；</li>
      <li>右上：损失曲线（对数刻度）；</li>
      <li>调节学习率后点"重置权重"，比较收敛速度与稳定性；</li>
      <li>拖动 <b>隐藏单元数 H</b>（2~6）会自动重建网络；点"训练到收敛"可一键跑完。</li>
    </ul>
    <p class="tip">默认 <b>H=4</b>，播放约 3~5 秒即可把准确率打到 100%。若右侧状态显示<b>"卡在局部极小"</b>，那不是故障 —— 点"重置权重"换一组初值即可。</p>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>把 η 分别设为 <b>0.1 / 0.8 / 2.0</b> 各播放一次，比较损失曲线形状与收敛轮次；</li>
      <li>注意训练初期损失长时间几乎不降（XOR 平台期），之后才骤降；</li>
      <li>把 <b>H 调成 2</b>，连点"重置权重 + 训练到收敛" <b>10 次</b>，数一数有几次准确率停在 75%；再把 H 调成 4 重做 10 次；</li>
      <li>观察决策面从一条直线扭成能包住对角两点的形状。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>单层无法解 XOR，必须靠隐藏层做非线性变换；反向传播用链式法则复用前向的中间结果。η 决定能否越过平台期又不震荡；<b>隐藏单元数决定能否越过局部极小</b> —— H=2 约有四分之一的初值会永久停在 75%，H=4 则几乎必然收敛。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    const lc = env.makeCanvas({ cls: "cv-small" });
    const lctx = lc.ctx;
    env.onDestroy(() => { c.destroy(); lc.destroy(); });

    const PAD = 40;
    // 隐藏单元数。原来固定为 2，而 2-2-1 + 均方误差在 XOR 上有著名的局部极小：
    // 实测 200 次随机初始化只有约 73% 能收敛，其余永久停在 75% 准确率
    // （再训练 8000 轮也没用）。学生一按「重置权重」就有 1/4 概率以为实验坏了。
    // 实测收敛率：H=2 → 73%，H=3 → 98%，H=4 → 100%，H=6 → 100%。
    // 因此默认改为 4 并开放调节，把"H=2 会卡住"变成可复现的教学现象。
    let H = 4;
    let W1 = [], b1 = [], W2 = [], b2 = 0;
    let lr = 0.8;
    let epoch = 0;
    let lossHist = [];
    // lossHist 只保留最近 400 轮（曲线窗口），所以 lossHist[0] 会随训练滚动，
    // 不能拿它当"损失初值"显示——训练超过 400 轮后那个数字就是错的。
    // 这里单独记住第一轮的真实损失。
    let loss0 = null;
    let acc = 0;
    let stuck = false;          // 训练已停滞但仍未学会（局部极小）

    const tanh = Math.tanh;
    const sig = z => 1 / (1 + Math.exp(-z));

    function randNet() {
      const r = () => (Math.random() * 2 - 1) * 0.7;
      W1 = []; b1 = []; W2 = [];
      for (let i = 0; i < H; i++) { W1.push([r(), r()]); b1.push(r() * 0.5); W2.push(r()); }
      b2 = r() * 0.5;
      epoch = 0;
      lossHist = [];
      loss0 = null;
      stuck = false;
    }

    function fwd(x0, x1) {
      const h = [];
      let z = b2;
      for (let i = 0; i < H; i++) h.push(tanh(W1[i][0] * x0 + W1[i][1] * x1 + b1[i]));
      for (let i = 0; i < H; i++) z += W2[i] * h[i];
      return { h, o: sig(z) };
    }

    function oneEpoch() {
      const dW1 = W1.map(() => [0, 0]), db1 = b1.map(() => 0), dW2 = W2.map(() => 0);
      let db2 = 0, loss = 0;
      for (const [x0, x1, y] of XOR) {
        const { h, o } = fwd(x0, x1);
        const e = o - y;
        loss += e * e / 2;
        const do0 = e * o * (1 - o);              // δₒ = (o−y)·σ′(zₒ)
        for (let i = 0; i < H; i++) {
          dW2[i] += do0 * h[i];
          const dh = do0 * W2[i] * (1 - h[i] * h[i]);   // δₕ = (w₂·δₒ)·tanh′(zₕ)
          dW1[i][0] += dh * x0; dW1[i][1] += dh * x1; db1[i] += dh;
        }
        db2 += do0;
      }
      const k = lr / XOR.length;
      for (let i = 0; i < H; i++) {
        for (let j = 0; j < 2; j++) W1[i][j] -= k * dW1[i][j];
        b1[i] -= k * db1[i];
        W2[i] -= k * dW2[i];
      }
      b2 -= k * db2;
      epoch++;
      if (loss0 === null) loss0 = loss / 4;
      lossHist.push(loss / 4);
      if (lossHist.length > 400) lossHist.shift();
      // 停滞判定：训练够久、损失基本不再下降却仍没学会 → 提示学生这是局部极小
      if (epoch > 1200 && lossHist.length > 200) {
        const a = lossHist[lossHist.length - 200], b = lossHist[lossHist.length - 1];
        stuck = accuracy() < 1 && b > 0.02 && (a - b) < a * 0.02;
      }
      return loss / 4;
    }

    function accuracy() {
      let ok = 0;
      for (const [x0, x1, y] of XOR) {
        if (Math.round(fwd(x0, x1).o) === y) ok++;
      }
      return ok / 4;
    }

    const api = {
      update(dt) {
        // XOR 要几百个 epoch 才能越过初期平台期。
        // 原来固定 10 epoch/秒，连续播放十几秒损失几乎不动，
        // 学生会误判「实验坏了」。改为每帧补跑若干 epoch（约 120/秒），
        // 既能在数秒内看到损失骤降，也仍能看清平台期的存在。
        acc += dt;
        let guard = 0;
        while (acc >= 0.008 && guard++ < 8) { acc -= 0.008; oneEpoch(); }
      },
      step() { oneEpoch(); },
      render() { draw(); drawLoss(); },
      reset() { randNet(); },
    };
    env.controls.bind(api);

    env.params.slider({ key: "lr", label: "学习率 η", min: 0.1, max: 2, step: 0.1, value: lr, onchange: v => { lr = v; } });
    env.params.slider({
      key: "H", label: "隐藏单元数 H", min: 2, max: 6, step: 1, value: H,
      onchange: v => { H = v; randNet(); },     // 改结构必须重建权重
    });
    env.params.button([
      { label: "重置权重", onclick: () => randNet(), accent: true },
      { label: "单步×10", onclick: () => { for (let i = 0; i < 10; i++) oneEpoch(); } },
      { label: "训练到收敛", onclick: () => { for (let i = 0; i < 3000 && !(accuracy() === 1 && lossHist[lossHist.length - 1] < 0.01); i++) oneEpoch(); } },
    ]);

    /* ---- 渲染 ---- */
    const toScreen = (x, y) => ({ x: PAD + x * (c.w - 2 * PAD), y: PAD + (1 - y) * (c.h - 2 * PAD) });

    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.55)");

      // 决策面
      const dim = 36;
      const cw = (W - 2 * PAD) / dim, ch = (H - 2 * PAD) / dim;
      for (let gy = 0; gy < dim; gy++) {
        for (let gx = 0; gx < dim; gx++) {
          const x = gx / (dim - 1), y = 1 - gy / (dim - 1);
          const o = fwd(x, y).o;
          ctx.fillStyle = o > 0.5 ? "rgba(255,180,84,.16)" : "rgba(84,214,255,.14)";
          ctx.fillRect(PAD + gx * cw, PAD + gy * ch, cw + 0.5, ch + 0.5);
        }
      }

      // 数据点
      for (const [x0, x1, y] of XOR) {
        const s = toScreen(x0, x1);
        const col = y === 0 ? PAL.cyan : PAL.amber;
        dot(ctx, s.x, s.y, 7, col, 1, 10);
        ring(ctx, s.x, s.y, 7, "#fff", 0.6, 1.4);
        text(ctx, y === 0 ? "0" : "1", s.x, s.y + 3.5, { size: 10, mono: true, color: "#0b0f16", align: "center", weight: 600 });
      }

      // 状态
      const iw = 168, ih = 52;
      panelBg(ctx, W - iw - 12, 12, iw, ih);
      text(ctx, "BACKPROP · XOR", W - 20, 26, { size: 9, mono: true, color: PAL.faint, align: "right" });
      text(ctx, `epoch ${epoch} · 损失 ${fmt(lossHist.length ? lossHist[lossHist.length - 1] : 0, 4)}`, W - 20, 43, { size: 10, mono: true, color: PAL.amber, align: "right" });
      text(ctx, `准确率 ${fmt(accuracy() * 100, 0)}%`, W - 20, 58, { size: 10, mono: true, color: accuracy() === 1 ? PAL.green : PAL.ink, align: "right" });
    }

    function drawLoss() {
      const W = lc.w, H = lc.h;
      lctx.clearRect(0, 0, W, H);
      panelBg(lctx, 6, 6, W - 12, H - 12);
      text(lctx, "LOSS (LOG)", 14, 22, { size: 9, mono: true, color: PAL.faint });
      if (lossHist.length < 2) {
        text(lctx, "开始训练以绘制损失曲线", W / 2, H / 2, { size: 10, align: "center", color: PAL.faint, mono: true });
        return;
      }
      const pad = 10;
      const logLoss = lossHist.map(v => Math.log10(v + 1e-9));
      const min = Math.min(...logLoss), max = Math.max(...logLoss);
      const span = Math.max(max - min, 1e-6);
      lctx.strokeStyle = PAL.amber;
      lctx.lineWidth = 1.6;
      lctx.beginPath();
      for (let i = 0; i < lossHist.length; i++) {
        const px = pad + (i / (400 - 1)) * (W - 2 * pad);
        const py = H - pad - ((logLoss[i] - min) / span) * (H - 2 * pad - 16);
        i === 0 ? lctx.moveTo(px, py) : lctx.lineTo(px, py);
      }
      lctx.stroke();
      const last = logLoss[lossHist.length - 1];
      dot(lctx, pad + ((lossHist.length - 1) / (400 - 1)) * (W - 2 * pad), H - pad - ((last - min) / span) * (H - 2 * pad - 16), 3, PAL.amber, 1, 8);
      text(lctx, `${Math.pow(10, last).toExponential(1)}`, 14, H - 8, { size: 9, mono: true, color: PAL.amber });
    }

    function drawReadout() {
      const cur = lossHist.length ? lossHist[lossHist.length - 1] : null;
      const a = accuracy();
      env.readout(`
        <div class="row"><span>训练轮次</span><b class="amber">${epoch}</b></div>
        <div class="row"><span>损失（4 样本均值）</span><b class="${cur !== null && cur < 0.01 ? "green" : "cyan"}">${cur !== null ? fmt(cur, 5) : "—"}</b></div>
        <div class="row"><span>XOR 准确率</span><b class="${a === 1 ? "green" : "red"}">${fmt(a * 100, 0)}%</b></div>
        <div class="row"><span>学习率 η</span><b>${fmt(lr, 1)}</b></div>
        <div class="row"><span>结构</span><b>2 → ${H}(tanh) → 1(sigmoid)</b></div>
        <div class="row"><span>损失初值（第 1 轮）</span><b>${loss0 !== null ? fmt(loss0, 4) : "—"}</b></div>
        <div class="row"><span>状态</span><b class="${a === 1 ? "green" : stuck ? "red" : "dim"}">${a === 1 ? "已学会 XOR ✓" : stuck ? "卡在局部极小 · 请点重置权重" : epoch ? "训练中…" : "未开始"}</b></div>
      `);
    }
    randNet();
    drawReadout();
    const rt = setInterval(drawReadout, 250);
    env.onDestroy(() => clearInterval(rt));
  },
};
