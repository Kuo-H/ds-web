/* ==========================================================================
   实验 10 · 卷积神经网络（CNN 卷积）
   在自绘图像上滑动卷积核，观察特征图如何生成
   ========================================================================== */

import { clamp, rand, fmt, PAL, rgba, dot, line, text, drawGrid, panelBg } from "../engine.js";

const FILTERS = {
  sobelx: {
    name: "边缘检测 X", k: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]],
  },
  sobely: {
    name: "边缘检测 Y", k: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]],
  },
  sharpen: {
    name: "锐化", k: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]],
  },
  blur: {
    name: "高斯模糊", k: [[1, 2, 1], [2, 4, 2], [1, 2, 1]].map(r => r.map(v => v / 16)),
  },
  emboss: {
    name: "浮雕", k: [[-2, -1, 0], [-1, 1, 1], [0, 1, 2]],
  },
};

export default {
  id: "cnn",
  title: "卷积神经网络 CNN",
  en: "Convolutional Network",
  section: "dl",
  tags: ["卷积", "特征图", "池化"],
  summary: "在画布上随手涂鸦，看 3×3 卷积核如何滑动扫描并提取特征。",
  hint: `在左侧 <span class="k">涂鸦</span> · 按空格让卷积核滑动扫描`,
  theory: `
    <h3>1 · 卷积操作</h3>
    <p>卷积核（滤波器）是一个小矩阵，在图像上<b>滑动</b>，每个位置做一次点乘求和：</p>
    <div class="formula">FM(i,j) = Σₐ Σᵦ K(a,b) · Img(i+a, j+b) + bias</div>
    <p>结果称为<b>特征图</b>：核在哪儿"响应强烈"，哪儿的特征就被激活 —— 边缘核响应边缘，模糊核平滑细节。</p>
    <h3>2 · 局部连接与参数共享</h3>
    <ul>
      <li>每个输出只看一小块<b>感受野</b>（3×3），而非全图 —— 参数量大幅减少；</li>
      <li>同一个核滑遍全图，<b>共享权重</b> —— 同一特征处处可识别（平移等变性）。</li>
    </ul>
    <h3>3 · 池化</h3>
    <div class="formula">MaxPool：每个 2×2 窗口取最大值</div>
    <p>降采样保留最强响应、增强平移不变性，同时缩小特征图尺寸。</p>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>画一条竖线，用"边缘检测 X"卷积 —— 只有左右边界处强烈响应；</li>
      <li>换"高斯模糊"：特征图变得平滑，边缘被抹去。</li>
    </ul>
  `,
  code: `
import random

def conv2d(img, kernel, stride=1):
    """2D 卷积：img(H×W) * kernel(K×K) → 特征图"""
    H, W = len(img), len(img[0])
    K = len(kernel)
    out_h = (H - K) // stride + 1
    out_w = (W - K) // stride + 1
    out = [[0.0]*out_w for _ in range(out_h)]
    for i in range(0, H - K + 1, stride):
        for j in range(0, W - K + 1, stride):
            s = 0.0
            for ci in range(K):
                for cj in range(K):
                    s += img[i+ci][j+cj] * kernel[ci][cj]
            out[i//stride][j//stride] = s
    return out

def max_pool(feature_map, pool_size=2, stride=2):
    """最大池化：降采样，保留局部最强响应"""
    H, W = len(feature_map), len(feature_map[0])
    out_h, out_w = H // pool_size, W // pool_size
    out = [[0.0]*out_w for _ in range(out_h)]
    for i in range(out_h):
        for j in range(out_w):
            best = -float('inf')
            for pi in range(pool_size):
                for pj in range(pool_size):
                    best = max(best, feature_map[i*pool_size+pi][j*pool_size+pj])
            out[i][j] = best
    return out

# ---------- 运行示例 ----------
random.seed(0)
img = [[random.random() for _ in range(8)] for _ in range(8)]
sobel_x = [[-1, 0, 1],
           [-2, 0, 2],
           [-1, 0, 1]]

feat = conv2d(img, sobel_x, stride=1)   # 特征图
pooled = max_pool(feat, pool_size=2)    # 池化
print(f"输入尺寸:   {len(img)}×{len(img[0])}")
print(f"特征图尺寸: {len(feat)}×{len(feat[0])}")
print(f"池化后尺寸: {len(pooled)}×{len(pooled[0])}")
all_vals = [v for row in feat for v in row]
print(f"特征图最小/最大: {min(all_vals):.3f} / {max(all_vals):.3f}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>在左侧画布<b>按住拖动涂鸦</b>（或先用"预设图案"生成样例）；</li>
      <li>选择<b>卷积核</b>，按 <b>空格</b> 播放核滑动扫描（默认约 4.5 秒扫完 26×26），按 <b>→</b> 单步移动一格；</li>
      <li>想逐格看清计算过程就把<b>滑动速度</b>调到 20~40 格/秒；</li>
      <li>勾选<b>最大池化</b>观察特征图降采样；</li>
      <li>切换"画笔 / 橡皮"修改图像后重新卷积。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>分别涂一条竖线和一条横线，都用「边缘检测 X」核扫描，比较特征图响应强弱；</li>
      <li>勾选最大池化，观察 26×26 → 13×13 后丢失了什么信息；</li>
      <li>换成「模糊」核再扫一遍，对比特征图差异。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>卷积核是<b>模式匹配器</b>：与核形状吻合的局部会产生强响应，所以边缘检测核只对垂直/水平边缘敏感；池化用位置精度换取平移不变性和降维。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    const oc = env.makeCanvas();
    const octx = oc.ctx;
    env.onDestroy(() => { c.destroy(); oc.destroy(); });

    const SIZE = 28, KS = 3, FS = SIZE - KS + 1;   // 26
    let img = new Float32Array(SIZE * SIZE);
    let fm = new Float32Array(FS * FS);
    let fmReady = false;
    let scanPos = -1;               // 当前滑动位置（-1 = 未开始）
    let filterKey = "sobelx";
    let pooling = true;
    let paintMode = "pen";          // pen | eraser
    let painting = false;
    let acc = 0;
    let scanSpeed = 150;            // 滑动速度（格/秒）；676 格约 4.5 秒扫完

    /* ---- 预设图案 ---- */
    function preset() {
      img.fill(0);
      // 一个正方形 + 斜线
      for (let i = 4; i <= 23; i++) { img[i * SIZE + 6] = 1; img[i * SIZE + 6 + 8] = 1; img[6 * SIZE + i] = 1; img[23 * SIZE + i] = 1; }
      for (let i = 0; i < 24; i++) img[(i + 2) * SIZE + (i + 2)] = 1;
      resetScan();
    }
    function noise() {
      img.fill(0);
      for (let i = 0; i < SIZE * SIZE; i++) if (Math.random() < 0.22) img[i] = 1;
      resetScan();
    }
    function resetScan() {
      fmReady = false;
      scanPos = -1;
    }

    function computeCell(r, c) {
      const k = FILTERS[filterKey].k;
      let s = 0;
      for (let a = 0; a < KS; a++) for (let b = 0; b < KS; b++) {
        s += k[a][b] * img[(r + a) * SIZE + (c + b)];
      }
      return s;
    }

    function nextScan() {
      scanPos++;
      if (scanPos >= FS * FS) {
        // 全部完成：若池化，生成池化图
        if (pooling) {
          for (let r = 0; r < FS; r++) for (let cc = 0; cc < FS; cc++) fm[r * FS + cc] = computeCell(r, cc);
        }
        fmReady = true;
        scanPos = FS * FS - 1;
        return;
      }
      const r = Math.floor(scanPos / FS), cc = scanPos % FS;
      fm[r * FS + cc] = computeCell(r, cc);
    }

    const api = {
      update(dt) {
        // 原写法 if (acc >= 0.03) { acc = 0; ... } 有两个问题：
        //   ① acc 直接归零会丢掉余量，60fps 下实际每两帧才扫一格 → 只有 30 格/秒；
        //   ② 26×26=676 格因此要 22 秒才扫完一遍，学生会以为程序卡死。
        // 改成 while + 减法，并开放速度调节，默认 150 格/秒（约 4.5 秒扫完）。
        const iv = 1 / scanSpeed;
        acc += dt;
        let guard = 0;
        while (acc >= iv && !fmReady && guard++ < 60) { acc -= iv; nextScan(); }
        if (acc > iv * 4) acc = iv * 4;
      },
      step() { if (!fmReady) nextScan(); },
      render() { draw(); drawOut(); },
      reset() { resetScan(); },
    };
    env.controls.bind(api);

    env.params.select({
      label: "卷积核（3×3）", value: "sobelx",
      options: Object.entries(FILTERS).map(([k, v]) => ({ label: v.name, value: k })),
      onchange: v => { filterKey = v; resetScan(); },
    });
    env.params.toggle({ label: "最大池化 2×2", value: pooling, onchange: v => { pooling = v; resetScan(); } });
    env.params.slider({
      key: "scanSpeed", label: "滑动速度（格/秒）", min: 20, max: 400, step: 20, value: scanSpeed,
      onchange: v => { scanSpeed = v; },
    });
    env.params.button([
      { label: "画笔", onclick: () => { paintMode = "pen"; }, accent: paintMode === "pen" },
      { label: "橡皮", onclick: () => { paintMode = "eraser"; }, accent: paintMode === "eraser" },
    ]);
    env.params.button([
      { label: "预设图案", onclick: preset },
      { label: "随机噪声", onclick: noise },
      { label: "清空", onclick: () => { img.fill(0); resetScan(); } },
    ]);

    /* ---- 涂鸦 ---- */
    const pos = e => {
      const r = c.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    // 输入图的网格几何（唯一来源）。draw() 与 paint() 必须共用，
    // 否则鼠标落点与屏幕上显示的格子不对应，笔迹会画到错误的位置。
    const gridGeom = () => {
      const W = c.w, H = c.h;
      const cell = Math.min((W - 16) / SIZE, (H - 40) / SIZE);
      return { cell, ox: (W - cell * SIZE) / 2, oy: (H - cell * SIZE) / 2 + 6 };
    };
    const paint = (px, py) => {
      const { cell, ox, oy } = gridGeom();
      const cx = Math.floor((px - ox) / cell), cy = Math.floor((py - oy) / cell);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = cx + dx, yy = cy + dy;
        if (xx >= 0 && xx < SIZE && yy >= 0 && yy < SIZE) {
          img[yy * SIZE + xx] = paintMode === "pen" ? 1 : 0;
        }
      }
      resetScan();
    };
    c.canvas.addEventListener("pointerdown", e => {
      painting = true;
      paint(pos(e).x, pos(e).y);
      c.canvas.setPointerCapture(e.pointerId);
    });
    c.canvas.addEventListener("pointermove", e => { if (painting) paint(pos(e).x, pos(e).y); });
    const up = () => { painting = false; };
    c.canvas.addEventListener("pointerup", up);
    c.canvas.addEventListener("pointercancel", up);

    /* ---- 渲染：输入图 ---- */
    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      const { cell, ox, oy } = gridGeom();

      for (let r = 0; r < SIZE; r++) for (let cc = 0; cc < SIZE; cc++) {
        const v = img[r * SIZE + cc];
        ctx.fillStyle = v > 0.5 ? "rgba(255,255,255,.92)" : "rgba(21,28,39,.6)";
        ctx.fillRect(ox + cc * cell, oy + r * cell, cell - 0.5, cell - 0.5);
      }
      text(ctx, "输入图像 28×28", W / 2, 12, { size: 10.5, mono: true, color: PAL.dim, align: "center" });

      // 卷积核窗口
      if (!fmReady && scanPos >= 0) {
        const r = Math.floor(scanPos / FS), cc = scanPos % FS;
        ctx.save();
        ctx.strokeStyle = PAL.amber;
        ctx.lineWidth = 2;
        ctx.shadowColor = PAL.amber;
        ctx.shadowBlur = 8;
        ctx.strokeRect(ox + cc * cell - 1.5, oy + r * cell - 1.5, cell * KS + 1.5, cell * KS + 1.5);
        ctx.restore();
        // 核内数值
        const k = FILTERS[filterKey].k;
        for (let a = 0; a < KS; a++) for (let b = 0; b < KS; b++) {
          text(ctx, fmt(k[a][b], 0), ox + (cc + b) * cell + cell / 2, oy + (r + a) * cell + cell / 2 + 3,
            { size: cell > 13 ? 8 : 6, mono: true, color: PAL.amber, align: "center", weight: 600 });
        }
        const s = `${fmt(scanPos + 1, 0)} / ${FS * FS}`;
        text(ctx, `卷积中 ${s}`, W / 2, H - 8, { size: 10, mono: true, color: PAL.amber, align: "center" });
      } else {
        text(ctx, fmReady ? "卷积完成" : "按空格开始卷积", W / 2, H - 8, { size: 10, mono: true, color: fmReady ? PAL.green : PAL.faint, align: "center" });
      }

      // 核预览
      const k = FILTERS[filterKey].k;
      const ps = 11, px = 10, py = 10;
      panelBg(ctx, px - 6, py - 6, ps * 3 + 12, ps * 3 + 18);
      text(ctx, FILTERS[filterKey].name, px + ps * 1.5, py - 2, { size: 8.5, mono: true, color: PAL.amber, align: "center" });
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        ctx.fillStyle = "rgba(21,28,39,.8)";
        ctx.fillRect(px + b * ps, py + a * ps, ps - 1, ps - 1);
        text(ctx, fmt(k[a][b], 0), px + b * ps + ps / 2, py + a * ps + ps / 2 + 3, { size: 8, mono: true, color: PAL.ink, align: "center" });
      }
    }

    /* ---- 渲染：特征图 ---- */
    function drawOut() {
      const W = oc.w, H = oc.h;
      octx.clearRect(0, 0, W, H);
      const dim = pooling ? Math.ceil(FS / 2) : FS;
      const cell = Math.min((W - 16) / dim, (H - 40) / dim);
      const ox = (W - cell * dim) / 2, oy = (H - cell * dim) / 2 + 6;

      let maxA = 1;
      for (let i = 0; i < FS * FS; i++) maxA = Math.max(maxA, Math.abs(fm[i]));

      for (let r = 0; r < dim; r++) for (let cc = 0; cc < dim; cc++) {
        let v = 0;
        if (pooling) {
          for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
            const rr = r * 2 + a, ccc = cc * 2 + b;
            if (rr < FS && ccc < FS) v = Math.max(v, fm[rr * FS + ccc]);
          }
        } else {
          v = fm[r * FS + cc];
        }
        const t = clamp(v / maxA, -1, 1);
        const a = Math.min(1, Math.abs(t) * 0.9 + 0.04);
        octx.fillStyle = t >= 0 ? `rgba(255,180,84,${a})` : `rgba(84,214,255,${a})`;
        octx.fillRect(ox + cc * cell, oy + r * cell, cell - 0.5, cell - 0.5);
      }
      text(octx, `特征图 ${dim}×${dim}${pooling ? "（最大池化）" : ""}`, W / 2, 12, { size: 10.5, mono: true, color: PAL.dim, align: "center" });
      text(octx, `响应强度 max|v| = ${fmt(maxA, 1)}`, W / 2, H - 8, { size: 9.5, mono: true, color: PAL.faint, align: "center" });
    }

    function drawReadout() {
      const k = FILTERS[filterKey].k;
      env.readout(`
        <div class="row"><span>卷积核</span><b class="amber">${FILTERS[filterKey].name}</b></div>
        <div class="row"><span>核权重</span><b>${k.flat().map(v => fmt(v, 1)).join(" ")}</b></div>
        <div class="row"><span>滑动进度</span><b>${fmReady ? "100%" : Math.round((scanPos + 1) / (FS * FS) * 100) + "%"}</b></div>
        <div class="row"><span>特征图尺寸</span><b class="cyan">${FS}×${FS}${pooling ? " → " + Math.ceil(FS / 2) + "×" + Math.ceil(FS / 2) : ""}</b></div>
        <div class="row"><span>感受野</span><b>3×3 · 步长 1</b></div>
        <div class="row"><span>绘制工具</span><b>${paintMode === "pen" ? "画笔" : "橡皮"}</b></div>
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 250);
    env.onDestroy(() => clearInterval(rt));

    preset();
  },
};
