/* ==========================================================================
   实验 02 · K-Means 聚类
   点击添加数据点，单步观察"指派-更新"迭代如何收敛
   ========================================================================== */

import { clamp, rand, randi, fmt, PAL, rgba, dot, ring, line, text, drawGrid, panelBg } from "../engine.js";

const CLUSTER_COLORS = ["#54d6ff", "#ffb454", "#7ee2a8", "#b48cff", "#ff6b7a", "#ff8a5c"];

export default {
  id: "kmeans",
  title: "K-Means 聚类",
  en: "K-Means Clustering",
  section: "ml",
  tags: ["聚类", "无监督学习", "EM 思想"],
  summary: "点击添加数据点，观察「指派—更新」两阶段迭代如何把数据聚成 K 簇。",
  hint: `点击画布 <span class="k">加点</span> · 右键 <span class="k">删除</span> · 单步看迭代`,
  theory: `
    <h3>1 · 目标</h3>
    <p>把 n 个样本划分成 <b>K 个簇</b>，使每个样本到其簇中心的距离平方和（SSE）最小。这是最经典的无监督学习算法。</p>
    <h3>2 · 算法：两阶段迭代</h3>
    <div class="formula">① 指派（E 步）：每个点归入距离最近的簇中心<br/>② 更新（M 步）：每个簇中心 = 簇内所有点的均值</div>
    <p>反复执行直到簇中心不再移动（或达到轮数上限）。这本质上是 <b>EM 算法</b>的离散版：指派是硬决策的"期望"，更新是"极大化"。</p>
    <h3>3 · 关键性质</h3>
    <ul>
      <li>SSE 单调不增，算法保证收敛到<b>局部最优</b>（对初始化敏感）；</li>
      <li>初始化不同 → 结果可能不同：常用 K-Means++ 改进初始化；</li>
      <li>K 需要事先给定 —— 肘部法则用 SSE 曲线辅助选 K。</li>
    </ul>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>单步观察：先看到"指派"改变点颜色，再看到中心跳向新位置；</li>
      <li>把 K 调到 5 但数据只有 3 团，观察簇如何被"硬拆"。</li>
    </ul>
  `,
  code: `
from random import choices

def dist(a, b):
    """欧氏距离（二维）"""
    return ((a[0] - b[0])**2 + (a[1] - b[1])**2) ** 0.5

def mean(pts):
    """求一组点的均值（二维）"""
    n = len(pts)
    return [sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n]

def kmeans(X, k, max_iter=100):
    """K-Means 聚类：E步（指派）+ M步（更新中心）"""
    centers = X[:k].copy()
    for epoch in range(max_iter):
        # E步：每个点指派到最近的中心
        labels = [min(range(k), key=lambda j: dist(x, centers[j]))
                  for x in X]
        # M步：重新计算中心（簇内均值）
        new_centers = []
        for j in range(k):
            cluster = [X[i] for i in range(len(X)) if labels[i] == j]
            new_centers.append(mean(cluster) if cluster else centers[j])
        if new_centers == centers:
            print(f"第 {epoch} 轮收敛")
            break
        centers = new_centers
    return labels, centers

# ---------- 运行示例 ----------
import random
random.seed(42)
# 生成两团高斯分布的点
X = []
for _ in range(30):
    X.append((random.gauss(2, 0.5) + 2, random.gauss(2, 0.5) + 2))
for _ in range(30):
    X.append((random.gauss(2, 0.5) - 2, random.gauss(2, 0.5) - 2))

labels, centers = kmeans(X, k=2)
print(f"簇数: 2  样本数: {len(X)}")
print(f"中心: {centers}")
print(f"每簇点数: {[labels.count(j) for j in range(2)]}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li><b>点击画布</b>添加数据点，<b>右键</b>删除；</li>
      <li>用滑块调整 <b>K</b>（簇数）；点击"初始化中心"可手动重新撒一次随机中心（<b>不点也行</b>，首次单步会自动完成）；</li>
      <li>按 <b>→</b> 单步执行一轮"指派 + 更新"，按 <b>空格</b> 连续播放，直到状态显示"已收敛"；</li>
      <li>点击"随机数据"生成 3 团高斯分布的点。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>不动数据，连续点 3 次「初始化中心」并各自播放到收敛，比较三次最终 SSE 是否相同；</li>
      <li>把 K 从 2 逐步调到 6，观察 SSE 是否单调下降；</li>
      <li>手工在两团点中间补一串点，看簇边界如何被拉扯。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>K-means 只保证收敛到<b>局部</b>最优，结果依赖初始中心；SSE 随 K 增大必然下降，所以不能用 SSE 选 K（要用肘部法或轮廓系数）。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const PAD = 40;
    let pts = genData(60);
    let k = 3;
    let centers = [];
    let labels = new Array(pts.length).fill(-1);
    let iter = 0;
    let done = false;
    let sse = 0;

    function genData(n) {
      const arr = [];
      const clusters = [
        [0.28, 0.3], [0.72, 0.72], [0.68, 0.26], [0.22, 0.75],
      ];
      const pick = () => clusters[randi(0, 2)];
      for (let i = 0; i < n; i++) {
        const c0 = pick();
        arr.push({ x: clamp(c0[0] + rand(-0.09, 0.09), 0.02, 0.98), y: clamp(c0[1] + rand(-0.09, 0.09), 0.02, 0.98) });
      }
      return arr;
    }

    function initCenters() {
      const idx = [];
      while (idx.length < Math.min(k, pts.length)) {
        const r = randi(0, pts.length - 1);
        if (!idx.includes(r)) idx.push(r);
      }
      centers = idx.map(i => ({ x: pts[i].x, y: pts[i].y }));
      labels.fill(-1);
      iter = 0; done = false;
    }

    function assign() {
      let changed = false;
      sse = 0;
      for (let i = 0; i < pts.length; i++) {
        let best = 0, bd = Infinity;
        for (let j = 0; j < centers.length; j++) {
          const d = Math.hypot(pts[i].x - centers[j].x, pts[i].y - centers[j].y);
          if (d < bd) { bd = d; best = j; }
        }
        if (labels[i] !== best) changed = true;
        labels[i] = best;
        sse += bd * bd;
      }
      return changed;
    }

    function updateCenters() {
      const sums = centers.map(() => ({ x: 0, y: 0, n: 0 }));
      for (let i = 0; i < pts.length; i++) {
        sums[labels[i]].x += pts[i].x;
        sums[labels[i]].y += pts[i].y;
        sums[labels[i]].n++;
      }
      let moved = false;
      for (let j = 0; j < centers.length; j++) {
        if (sums[j].n > 0) {
          const nx = sums[j].x / sums[j].n, ny = sums[j].y / sums[j].n;
          if (Math.hypot(nx - centers[j].x, ny - centers[j].y) > 1e-5) moved = true;
          centers[j].x = nx; centers[j].y = ny;
        }
      }
      return moved;
    }

    function oneIter() {
      if (done) return;
      // 首次「单步 / 播放」时若还没有簇中心，就地自动初始化。
      // 否则按钮点了完全没反应，用户会误以为实验坏了。
      // 本次只展示随机选出的初始中心（这本身就是 K-means 的第 0 步），
      // 下一步才开始真正的「分配 → 更新」迭代。
      if (centers.length === 0) { initCenters(); return; }
      const changed = assign();
      const moved = updateCenters();
      iter++;
      if (!changed && !moved) { done = true; iter--; }
    }

    const api = {
      update(dt) {
        acc += dt;
        if (acc >= 0.55) { acc = 0; oneIter(); }
      },
      step() { oneIter(); },
      render() { draw(); },
      reset() { initCenters(); },
    };
    env.controls.bind(api);

    let acc = 0;
    env.params.slider({
      key: "k", label: "簇数 K", min: 2, max: 6, step: 1, value: k,
      onchange: v => {
        k = v;
        labels = new Array(pts.length).fill(-1);
        centers = centers.slice(0, k);
        if (centers.length < k) initCenters();
        iter = 0; done = false;
      },
    });
    env.params.button([
      { label: "初始化中心", onclick: () => initCenters(), accent: true },
      { label: "随机数据", onclick: () => { pts = genData(60); labels = new Array(pts.length).fill(-1); centers = []; iter = 0; done = false; } },
      { label: "清空画布", onclick: () => { pts = []; labels = []; centers = []; iter = 0; done = false; } },
    ]);

    /* ---- 指针 ---- */
    const pos = e => {
      const r = c.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const toData = (px, py) => ({
      x: clamp((px - PAD) / (c.w - 2 * PAD), 0.01, 0.99),
      y: clamp(1 - (py - PAD) / (c.h - 2 * PAD), 0.01, 0.99),
    });
    const toScreen = (x, y) => ({ x: PAD + x * (c.w - 2 * PAD), y: PAD + (1 - y) * (c.h - 2 * PAD) });
    c.canvas.addEventListener("pointerdown", e => {
      const p = pos(e);
      if (e.button === 2) {
        const d = toData(p.x, p.y);
        for (let i = pts.length - 1; i >= 0; i--) {
          const s = toScreen(pts[i].x, pts[i].y);
          if (Math.hypot(p.x - s.x, p.y - s.y) < 10) {
            pts.splice(i, 1); labels.splice(i, 1);
            return;
          }
        }
        return;
      }
      const d = toData(p.x, p.y);
      pts.push({ x: d.x, y: d.y });
      labels.push(-1);
      if (centers.length === 0 && pts.length >= k) initCenters();
    });
    c.canvas.addEventListener("contextmenu", e => e.preventDefault());

    /* ---- 渲染 ---- */
    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.55)");

      // 簇间连线（弱）
      for (let i = 0; i < pts.length; i++) {
        if (labels[i] < 0 || !centers[labels[i]]) continue;
        const s = toScreen(pts[i].x, pts[i].y);
        const cc = toScreen(centers[labels[i]].x, centers[labels[i]].y);
        line(ctx, s.x, s.y, cc.x, cc.y, CLUSTER_COLORS[labels[i]], 0.14, 1);
      }

      // 点
      for (let i = 0; i < pts.length; i++) {
        const s = toScreen(pts[i].x, pts[i].y);
        const col = labels[i] >= 0 ? CLUSTER_COLORS[labels[i]] : PAL.dim;
        dot(ctx, s.x, s.y, 4, col, labels[i] >= 0 ? 0.95 : 0.55, labels[i] >= 0 ? 5 : 0);
      }

      // 中心
      centers.forEach((c0, j) => {
        const s = toScreen(c0.x, c0.y);
        ctx.save();
        ctx.fillStyle = CLUSTER_COLORS[j];
        ctx.shadowColor = CLUSTER_COLORS[j];
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - 9); ctx.lineTo(s.x + 7, s.y); ctx.lineTo(s.x, s.y + 9); ctx.lineTo(s.x - 7, s.y);
        ctx.closePath(); ctx.fill();
        ctx.restore();
        ring(ctx, s.x, s.y, 13, CLUSTER_COLORS[j], 0.4, 1.5, true);
      });

      drawStatus(W, H);
    }

    function drawStatus(W, H) {
      const iw = 190, ih = 64;
      const ix = W - iw - 12, iy = 12;
      panelBg(ctx, ix, iy, iw, ih);
      text(ctx, "K-MEANS · ITERATION", ix + 8, iy + 14, { size: 9, mono: true, color: PAL.faint });
      text(ctx, `轮次 ${iter}${done ? " · 已收敛" : ""}`, ix + 8, iy + 32, { size: 11, mono: true, color: done ? PAL.green : PAL.amber });
      text(ctx, `SSE ${fmt(sse, 1)}`, ix + 8, iy + 49, { size: 10, mono: true, color: PAL.ink });
    }

    function drawReadout() {
      const counts = centers.map((_, j) => labels.filter(l => l === j).length);
      env.readout(`
        <div class="row"><span>数据点</span><b>${pts.length}</b></div>
        <div class="row"><span>迭代轮次</span><b class="amber">${iter}${done ? " ✓" : ""}</b></div>
        <div class="row"><span>SSE（簇内平方和）</span><b class="${done ? "green" : "cyan"}">${fmt(sse, 1)}</b></div>
        ${counts.map((n, j) => `<div class="row"><span style="color:${CLUSTER_COLORS[j]}">● 簇 ${j + 1}</span><b>${n} 点</b></div>`).join("")}
        <div class="row"><span>状态</span><b>${centers.length === 0 ? "按 → 单步 或 空格播放 即可开始" : done ? "已收敛" : "迭代中…"}</b></div>
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 250);
    env.onDestroy(() => clearInterval(rt));
  },
};
