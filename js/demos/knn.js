/* ==========================================================================
   实验 04 · K 近邻（KNN）
   拖拽查询点，观察 K 个邻居如何投票决定分类
   ========================================================================== */

import { clamp, rand, randi, fmt, PAL, rgba, dot, ring, line, text, drawGrid, panelBg } from "../engine.js";

const CLASS_COLORS = ["#54d6ff", "#ffb454", "#b48cff"];

export default {
  id: "knn",
  title: "K 近邻分类",
  en: "K-Nearest Neighbors",
  section: "ml",
  tags: ["分类", "非参数方法", "距离度量"],
  summary: "拖拽查询点，看 K 个最近邻居如何按距离投票决定分类结果。",
  hint: `拖拽 <span class="k">白色查询点</span> · 开启决策区域看整个平面`,
  theory: `
    <h3>1 · 核心思想</h3>
    <p>物以类聚：一个样本的类别由它最近的 <b>K 个</b>已知样本投票决定。没有训练过程 —— 训练集本身就是"模型"。</p>
    <h3>2 · 距离度量</h3>
    <div class="formula">d(p, q) = √( (x_p − x_q)² + (y_p − y_q)² )　（欧氏距离）</div>
    <p>换成曼哈顿距离、余弦相似度等，会得到不同的"邻居圈"。</p>
    <h3>3 · 投票与平局</h3>
    <p>K 个邻居中票数最多的类别胜出；平局时通常取距离更近者。K 是超参数：</p>
    <ul>
      <li><b>K 太小</b>（如 1）：对噪声敏感，过拟合；</li>
      <li><b>K 太大</b>：边界过于平滑，欠拟合（类别稀疏时甚至被"淹没"）。</li>
    </ul>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>开启<b>决策区域</b>：K 增大 → 类边界从"锯齿状"逐渐变"平滑"；</li>
      <li>把查询点拖进某个类别的"腹地"，看邻居圈如何全部被该类占领。</li>
    </ul>
  `,
  code: `
from collections import Counter
import math

def dist(a, b):
    return math.sqrt(sum((ai - bi)**2 for ai, bi in zip(a, b)))

def knn_predict(X_train, y_train, q, k=5):
    """K近邻分类：返回查询点 q 的预测标签"""
    dists = sorted((dist(q, x), y) for x, y in zip(X_train, y_train))
    votes = Counter(y for _, y in dists[:k])
    return votes.most_common(1)[0][0]        # 多数投票

# ---------- 运行示例 ----------
X_train = [(1,2),(1.5,1.8),(5,8),(8,8),(1,0.6),(9,11)]
y_train = [0, 0, 1, 1, 0, 1]
q = (3, 4.5)

for k in [1, 3, 5]:
    pred = knn_predict(X_train, y_train, q, k=k)
    dists = sorted(dist(q, x) for x in X_train)[:k]
    print(f"k={k:>1}  预测类={pred}  最近距离={[round(d,2) for d in dists]}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li><b>拖拽白色查询点</b>（或点击任意位置），实时观察 K 个邻居的变化；</li>
      <li>用滑块调整 <b>K</b>，观察决策边界如何随之平滑/粗糙；</li>
      <li>勾选<b>显示决策区域</b>，把整个平面按分类结果着色；</li>
      <li>点击"随机数据"生成新数据集，"随机查询点"把查询点丢到随机位置。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>把查询点拖到两类交界处，分别设 K=1 与 K=15，预测类别是否翻转？</li>
      <li>开启「决策区域」，把 K 从 1 调到 15，观察边界从锯齿变平滑的过程；</li>
      <li>找一个 K=1 判对、K 很大反而判错的位置。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>K 是偏差-方差的旋钮：K 太小紧贴噪声（过拟合、边界锯齿），K 太大被多数类淹没（欠拟合）；kNN 不训练，全部代价都在预测时。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const PAD = 40;
    let pts = genData();
    let k = 5;
    let q = { x: 0.5, y: 0.5 };
    let showRegion = true;
    let regionDirty = true;
    let region = null;      // Uint8Array 类别
    let regionDim = 34;
    let dragging = false;

    function genData() {
      const arr = [];
      const centers = [[0.25, 0.3], [0.75, 0.72], [0.72, 0.28]];
      for (let cl = 0; cl < 3; cl++) {
        for (let i = 0; i < 30; i++) {
          arr.push({
            x: clamp(centers[cl][0] + rand(-0.12, 0.12), 0.02, 0.98),
            y: clamp(centers[cl][1] + rand(-0.12, 0.12), 0.02, 0.98),
            cl,
          });
        }
      }
      return arr;
    }

    function neighbors(px, py) {
      const ds = [];
      for (let i = 0; i < pts.length; i++) {
        const d = Math.hypot(px - pts[i].x, py - pts[i].y);
        ds.push({ d, i });
      }
      ds.sort((a, b) => a.d - b.d);
      return ds;
    }

    function classify(px, py, kk) {
      const nn = neighbors(px, py).slice(0, kk);
      const counts = [0, 0, 0];
      for (const { i } of nn) counts[pts[i].cl]++;
      let best = 0;
      for (let cl = 1; cl < 3; cl++) if (counts[cl] > counts[best]) best = cl;
      return { label: best, nn, counts };
    }

    function rebuildRegion() {
      if (!showRegion) { region = null; return; }
      const dim = regionDim;
      region = new Uint8Array(dim * dim);
      for (let gy = 0; gy < dim; gy++) {
        for (let gx = 0; gx < dim; gx++) {
          const x = (gx + 0.5) / dim, y = (gy + 0.5) / dim;
          const ps = [];
          for (let i = 0; i < pts.length; i++) ps.push([Math.hypot(x - pts[i].x, y - pts[i].y), pts[i].cl]);
          ps.sort((a, b) => a[0] - b[0]);
          const cc = [0, 0, 0];
          for (let t = 0; t < k; t++) cc[ps[t][1]]++;
          let best = 0;
          if (cc[1] > cc[best]) best = 1;
          if (cc[2] > cc[best]) best = 2;
          region[gy * dim + gx] = best;
        }
      }
      regionDirty = false;
    }

    const api = {
      render() {
        if (regionDirty) rebuildRegion();
        draw();
      },
      reset() { q = { x: rand(0.15, 0.85), y: rand(0.15, 0.85) }; regionDirty = true; },
    };
    env.controls.bind(api);
    env.controls.setPlayable(false);

    env.params.slider({ key: "k", label: "K（邻居数）", min: 1, max: 15, step: 1, value: k, onchange: v => { k = v; regionDirty = true; } });
    env.params.toggle({ label: "显示决策区域", value: showRegion, onchange: v => { showRegion = v; regionDirty = true; } });
    env.params.button([
      { label: "随机数据", onclick: () => { pts = genData(); regionDirty = true; } },
      { label: "随机查询点", onclick: () => api.reset(), accent: true },
    ]);

    /* ---- 指针 ---- */
    const pos = e => {
      const r = c.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const toData = (px, py) => ({
      x: clamp((px - PAD) / (c.w - 2 * PAD), 0, 1),
      y: clamp(1 - (py - PAD) / (c.h - 2 * PAD), 0, 1),
    });
    const toScreen = (x, y) => ({ x: PAD + x * (c.w - 2 * PAD), y: PAD + (1 - y) * (c.h - 2 * PAD) });

    c.canvas.addEventListener("pointerdown", e => {
      const p = pos(e);
      const s = toScreen(q.x, q.y);
      if (Math.hypot(p.x - s.x, p.y - s.y) < 18) dragging = true;
      else {
        const d = toData(p.x, p.y);
        q.x = d.x; q.y = d.y;
        regionDirty = true;
      }
      c.canvas.setPointerCapture(e.pointerId);
    });
    c.canvas.addEventListener("pointermove", e => {
      if (!dragging) return;
      const d = toData(pos(e).x, pos(e).y);
      q.x = d.x; q.y = d.y;
      regionDirty = true;
    });
    const up = () => { dragging = false; };
    c.canvas.addEventListener("pointerup", up);
    c.canvas.addEventListener("pointercancel", up);

    /* ---- 渲染 ---- */
    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.55)");

      // 决策区域
      if (region) {
        const dim = regionDim;
        const cw = (W - 2 * PAD) / dim, ch = (H - 2 * PAD) / dim;
        for (let gy = 0; gy < dim; gy++) {
          for (let gx = 0; gx < dim; gx++) {
            const cl = region[gy * dim + gx];
            ctx.fillStyle = rgbaFromHex(CLASS_COLORS[cl], 0.09);
            ctx.fillRect(PAD + gx * cw, PAD + gy * ch, cw + 0.5, ch + 0.5);
          }
        }
      }

      // 训练点
      for (const p of pts) {
        const s = toScreen(p.x, p.y);
        dot(ctx, s.x, s.y, 3.4, CLASS_COLORS[p.cl], 0.92, 3);
      }

      // K 近邻连接线
      const res = classify(q.x, q.y, k);
      res.nn.slice(0, k).forEach(({ d, i }, rank) => {
        const p = pts[i];
        const s = toScreen(p.x, p.y);
        const qs = toScreen(q.x, q.y);
        const a = 0.85 * (1 - rank / (k + 1));
        line(ctx, qs.x, qs.y, s.x, s.y, CLASS_COLORS[p.cl], a * 0.5, 1.2);
        ring(ctx, s.x, s.y, 6, CLASS_COLORS[p.cl], a, 1.6);
      });

      // 距离圈
      for (let t = 1; t <= 3; t++) {
        const d = res.nn[Math.min(t - 1, res.nn.length - 1)].d;
        const qs = toScreen(q.x, q.y);
        ring(ctx, qs.x, qs.y, d * (c.w - 2 * PAD), PAL.ink, 0.22, 1, [3, 4]);
      }

      // 查询点
      const qs = toScreen(q.x, q.y);
      ctx.save();
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(qs.x, qs.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ring(ctx, qs.x, qs.y, 9, "#fff", 0.7, 1.5);

      drawVote(W, H, res);
    }

    function rgbaFromHex(hex, a) {
      const n = parseInt(hex.slice(1), 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    }

    function drawVote(W, H, res) {
      const iw = 178, ih = 74;
      const ix = W - iw - 12, iy = 12;
      panelBg(ctx, ix, iy, iw, ih);
      text(ctx, "KNN · VOTE", ix + 8, iy + 14, { size: 9, mono: true, color: PAL.faint });
      text(ctx, `K = ${k}`, ix + iw - 8, iy + 14, { size: 9, mono: true, color: PAL.amber, align: "right" });
      const total = res.counts.reduce((a, b) => a + b, 0);
      res.counts.forEach((n, cl) => {
        const y = iy + 28 + cl * 16;
        ctx.fillStyle = CLASS_COLORS[cl];
        ctx.fillRect(ix + 8, y - 7, 8, 8);
        ctx.fillStyle = PAL.ink;
        ctx.font = "10px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.fillText(`类别 ${cl + 1}`, ix + 20, y);
        ctx.textAlign = "right";
        ctx.fillStyle = cl === res.label ? PAL.amber : PAL.dim;
        ctx.fillText(`${n} 票`, ix + iw - 8, y);
      });
    }

    function drawReadout() {
      const res = classify(q.x, q.y, k);
      const nn = res.nn.slice(0, Math.min(k, 5));
      env.readout(`
        <div class="row"><span>预测类别</span><b class="amber">类别 ${res.label + 1}</b></div>
        <div class="row"><span>票数</span><b>${res.counts[res.label]} / ${k}</b></div>
        ${nn.map(({ d, i }, r) => `<div class="row"><span style="color:${CLASS_COLORS[pts[i].cl]}">● 第 ${r + 1} 近邻</span><b>d=${fmt(d * 100, 0)}</b></div>`).join("")}
        <div class="row"><span>查询点</span><b class="cyan">(${fmt(q.x, 2)}, ${fmt(q.y, 2)})</b></div>
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 200);
    env.onDestroy(() => clearInterval(rt));
  },
};
