/* ==========================================================================
   实验 01 · 线性回归与梯度下降
   拖拽数据点、调节学习率，观察梯度下降拟合直线
   ========================================================================== */

import { clamp, lerp, rand, fmt, PAL, rgba, dot, ring, line, text, drawGrid, panelBg, roundRect } from "../engine.js";

export default {
  id: "linear-regression",
  title: "线性回归与梯度下降",
  en: "Linear Regression",
  section: "ml",
  tags: ["回归", "梯度下降", "MSE"],
  summary: "拖拽数据点、调节学习率，观察梯度下降一步步逼近最优拟合直线。",
  hint: `拖拽 <span class="k">数据点</span> · 点击空白 <span class="k">加点</span> · 右键 <span class="k">删除</span>`,
  theory: `
    <h3>1 · 模型假设</h3>
    <p>线性回归假设目标值与特征之间存在线性关系：<b>ŷ = w·x + b</b>。训练的目标是找到参数 <b>(w, b)</b>，让预测线尽量"穿过"数据点云。</p>
    <h3>2 · 损失函数（MSE）</h3>
    <p>用均方误差衡量拟合质量 —— 所有点到直线的竖直距离平方的平均值：</p>
    <div class="formula">L(w, b) = (1/n) · Σᵢ (w·xᵢ + b − yᵢ)²</div>
    <p>损失是 <b>(w, b)</b> 的曲面，我们的任务是在这个曲面上找到最低点。</p>
    <h3>3 · 梯度下降</h3>
    <p>梯度 ∇L 指向损失上升最快的方向，因此沿反方向迈一小步即可下降：</p>
    <div class="formula">w ← w − η·(2/n)Σᵢ xᵢ(wxᵢ+b−yᵢ)<br/>b ← b − η·(2/n)Σᵢ (wxᵢ+b−yᵢ)</div>
    <p><b>η（学习率）</b>是步长：太小收敛缓慢，太大会在最低点附近震荡甚至发散 —— 这是整个深度学习中最核心的超参数之一。</p>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>学习率 <b>0.5</b> 左右：损失曲线来回跳动，权重在最优值附近振荡；</li>
      <li>学习率 <b>0.02</b> 左右：收敛极慢，肉眼几乎看不到直线移动；</li>
      <li>拖走几个离群点，观察直线如何"妥协"地偏转。</li>
    </ul>
  `,
  code: `
def gradient_descent(X, y, lr=0.1, epochs=200):
    """梯度下降求解一元线性回归 w*x + b = y"""
    w, b = 0.0, 0.0
    n = len(X)
    for _ in range(epochs):
        # 前向：预测
        y_pred = [w * x + b for x in X]
        # 误差
        err = [yp - yi for yp, yi in zip(y_pred, y)]
        # 偏导
        dw = 2 / n * sum(x * e for x, e in zip(X, err))
        db = 2 / n * sum(err)
        # 更新
        w -= lr * dw
        b -= lr * db
    return w, b

# ---------- 运行示例 ----------
X = [0.1, 0.3, 0.5, 0.7, 0.9]
y = [0.25, 0.48, 0.52, 0.71, 0.95]
w, b = gradient_descent(X, y, lr=0.1, epochs=200)
print(f"拟合结果: w={w:.4f}, b={b:.4f}")
print(f"预测值: {[round(w*x+b, 3) for x in X]}")
print(f"期望趋势: 随着 x 增大，y 也增大（正相关）")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li><b>拖拽</b>已有数据点可移动它，直线会随之重新拟合；</li>
      <li><b>点击空白处</b>添加新数据点，<b>右键</b>删除；</li>
      <li>调节<b>学习率</b>滑块后按<b>空格</b>播放梯度下降，观察收敛速度差异；</li>
      <li>按 <b>R</b> 或点击"随机数据"重新生成数据集。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>把学习率分别设为 <b>0.02</b> 和 <b>0.5</b> 各播放一次，记录「损失下降」达到 80% 各需多少轮次；</li>
      <li>拖动某个点使它远离直线（制造离群点），观察 MSE 为何对它惩罚特别重；</li>
      <li>沿直线方向再加 5 个点，看斜率 w 几乎不变 —— 说明冗余样本不提供新信息。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>梯度下降是沿损失曲面「下坡」：学习率决定步长，太小收敛慢、太大会震荡甚至发散；MSE 因为平方项而对离群点极其敏感。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const PAD = 46;
    let pts = genData();
    let w = 0.1, b = 0.2;
    let epoch = 0;
    let lossHist = [];
    let lr = 0.1;
    let dragIdx = -1;
    let lastLoss = 0;

    function genData() {
      const arr = [];
      for (let i = 0; i < 26; i++) {
        const x = rand(0.05, 0.95);
        const y = clamp(0.72 * x + 0.16 + rand(-0.1, 0.1), 0.04, 0.96);
        arr.push({ x, y });
      }
      return arr;
    }

    function lossOf() {
      let s = 0;
      for (const p of pts) { const e = w * p.x + b - p.y; s += e * e; }
      return s / pts.length;
    }

    function gdStep() {
      let dw = 0, db = 0;
      for (const p of pts) { const e = w * p.x + b - p.y; dw += p.x * e; db += e; }
      const k = 2 / pts.length;
      w -= lr * k * dw;
      b -= lr * k * db;
      epoch++;
      lastLoss = lossOf();
      lossHist.push(lastLoss);
      if (lossHist.length > 240) lossHist.shift();
    }

    const api = {
      update(dt) {
        const n = Math.max(1, Math.round(8 * dt));
        for (let i = 0; i < n; i++) gdStep();
      },
      render() { draw(); },
      reset() {
        w = rand(-0.5, 0.5); b = rand(-0.5, 0.5);
        epoch = 0; lossHist = [];
        lastLoss = lossOf();
      },
    };
    env.controls.bind(api);

    env.params.slider({ key: "lr", label: "学习率 η", min: 0.005, max: 0.5, step: 0.005, value: lr, onchange: v => { lr = v; } });
    env.params.button([
      { label: "随机数据", onclick: () => { pts = genData(); epoch = 0; lossHist = []; } },
      { label: "随机权重", onclick: () => api.reset(), accent: true },
    ]);

    /* ---- 指针交互 ---- */
    const pos = e => {
      const r = c.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const toData = (px, py) => ({
      x: clamp((px - PAD) / (c.w - 2 * PAD), 0, 1),
      y: clamp(1 - (py - PAD) / (c.h - 2 * PAD), 0, 1),
    });
    const toScreen = (x, y) => ({
      x: PAD + x * (c.w - 2 * PAD),
      y: PAD + (1 - y) * (c.h - 2 * PAD),
    });
    const hit = (px, py) => {
      for (let i = 0; i < pts.length; i++) {
        const s = toScreen(pts[i].x, pts[i].y);
        if (Math.hypot(px - s.x, py - s.y) < 11) return i;
      }
      return -1;
    };

    c.canvas.addEventListener("pointerdown", e => {
      const p = pos(e);
      dragIdx = hit(p.x, p.y);
      if (dragIdx < 0) {
        pts.push(toData(p.x, p.y));   // 点击空白加点
        dragIdx = pts.length - 1;
      }
      c.canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    c.canvas.addEventListener("pointermove", e => {
      const p = pos(e);
      if (dragIdx >= 0) {
        const d = toData(p.x, p.y);
        pts[dragIdx].x = d.x; pts[dragIdx].y = d.y;
      } else {
        c.canvas.style.cursor = hit(p.x, p.y) >= 0 ? "grab" : "crosshair";
      }
    });
    const up = e => { dragIdx = -1; };
    c.canvas.addEventListener("pointerup", up);
    c.canvas.addEventListener("pointercancel", up);
    c.canvas.addEventListener("contextmenu", e => {
      const p = pos(e);
      const i = hit(p.x, p.y);
      if (i >= 0) { pts.splice(i, 1); e.preventDefault(); }
    });

    /* ---- 渲染 ---- */
    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.55)");

      // 坐标轴
      ctx.strokeStyle = "rgba(139,152,171,.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, H - PAD); ctx.lineTo(W - PAD, H - PAD);
      ctx.moveTo(PAD, H - PAD); ctx.lineTo(PAD, PAD);
      ctx.stroke();
      text(ctx, "x", W - PAD + 8, H - PAD + 4, { size: 11, color: PAL.faint, mono: true });
      text(ctx, "y", PAD - 8, PAD - 4, { size: 11, color: PAL.faint, mono: true });
      for (let i = 1; i <= 4; i++) {
        const tx = PAD + i * (W - 2 * PAD) / 5;
        const ty = H - PAD + i * (H - 2 * PAD) / 5;
        text(ctx, (i / 5).toFixed(1), tx, H - PAD + 6, { size: 9.5, color: PAL.faint, mono: true, align: "center" });
        text(ctx, (1 - i / 5).toFixed(1), PAD - 6, ty, { size: 9.5, color: PAL.faint, mono: true, align: "right" });
      }

      // 残差线 + 拟合线
      const a = toScreen(0, w * 0 + b);
      const b2 = toScreen(1, w * 1 + b);
      for (const p of pts) {
        const s = toScreen(p.x, p.y);
        const sy = toScreen(p.x, w * p.x + b).y;
        line(ctx, s.x, s.y, s.x, sy, PAL.cyan, 0.28, 1);
      }
      ctx.save();
      ctx.strokeStyle = PAL.amber;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = PAL.amber;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y);
      ctx.stroke();
      ctx.restore();

      // 数据点
      for (const p of pts) {
        const s = toScreen(p.x, p.y);
        dot(ctx, s.x, s.y, 4.4, PAL.cyan, 1, 6);
        ring(ctx, s.x, s.y, 4.4, PAL.cyan, 0.35, 1);
      }

      // 损失曲线小窗
      drawLossInset(W, H);
    }

    function drawLossInset(W, H) {
      const iw = Math.min(168, W * 0.32), ih = 84;
      const ix = W - iw - 12, iy = 12;
      panelBg(ctx, ix, iy, iw, ih);
      text(ctx, "LOSS · MSE", ix + 8, iy + 14, { size: 9, mono: true, color: PAL.faint });
      if (lossHist.length < 2) {
        text(ctx, "按空格开始训练", ix + iw / 2, iy + ih / 2, { size: 10, align: "center", color: PAL.faint, mono: true });
        return;
      }
      const pad = 6;
      const max = Math.max(...lossHist, 1e-6);
      const n = lossHist.length;
      ctx.strokeStyle = PAL.amber;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const px = ix + pad + (i / (240 - 1)) * (iw - 2 * pad);
        const py = iy + ih - pad - (lossHist[i] / max) * (ih - 2 * pad);
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      const cur = lossHist[n - 1];
      const pxx = ix + pad + ((n - 1) / (240 - 1)) * (iw - 2 * pad);
      const pyy = iy + ih - pad - (cur / max) * (ih - 2 * pad);
      dot(ctx, pxx, pyy, 2.6, PAL.amber, 1, 8);
      text(ctx, fmt(cur, 4), ix + iw - 8, iy + ih - 8, { size: 9, mono: true, color: PAL.amber, align: "right" });
    }

    /* ---- 读数 ---- */
    function drawReadout() {
      const init = lossHist.length ? lossHist[0] : lastLoss;
      const prog = init > 1e-9 ? clamp(1 - lastLoss / init, 0, 1) : 0;
      env.readout(`
        <div class="row"><span>训练轮次</span><b class="amber">${epoch}</b></div>
        <div class="row"><span>当前损失 MSE</span><b class="${lastLoss > 0.03 ? "red" : "green"}">${fmt(lastLoss, 5)}</b></div>
        <div class="row"><span>参数 w（斜率）</span><b>${fmt(w, 4)}</b></div>
        <div class="row"><span>参数 b（截距）</span><b>${fmt(b, 4)}</b></div>
        <div class="row"><span>学习率 η</span><b class="cyan">${fmt(lr, 3)}</b></div>
        <div class="row"><span>损失下降</span><b class="green">${Math.round(prog * 100)}%</b></div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round(prog * 100)}%"></div></div>
      `);
    }
    api.drawReadout = drawReadout;
    drawReadout();

    // 每帧刷新读数（数据点被拖拽时损失实时变化）
    const roTimer = setInterval(drawReadout, 200);
    env.onDestroy(() => clearInterval(roTimer));
  },
};
