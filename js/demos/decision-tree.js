/* ==========================================================================
   实验 05 · 决策树（Gini 划分）
   在二维数据上逐层生长决策树，观察空间如何被递归切分
   ========================================================================== */

import { clamp, rand, fmt, PAL, rgba, dot, ring, line, text, drawGrid, panelBg } from "../engine.js";

const C0 = "#54d6ff", C1 = "#ffb454";

export default {
  id: "decision-tree",
  title: "决策树与 Gini 划分",
  en: "Decision Tree",
  section: "ml",
  tags: ["分类", "树模型", "信息增益"],
  summary: "单步生长一棵决策树，看递归切分如何把 XOR 型数据逐层分开。",
  hint: `按 <span class="k">→</span> 生长一层 · 右侧同步绘制树结构`,
  theory: `
    <h3>1 · 递归划分</h3>
    <p>决策树不断选择"最能分开数据"的特征阈值，把空间切成矩形：每个内部节点是一个 <b>if x&lt;t</b> 判断，每个叶节点输出一个类别。</p>
    <h3>2 · 划分准则：Gini 不纯度</h3>
    <div class="formula">Gini = 1 − Σⱼ pⱼ²　　（两类时 = 2p(1−p)）</div>
    <p>Gini 越小说明节点越"纯"。每步枚举所有特征与候选阈值，选择<b>加权子节点 Gini 最小</b>的划分：</p>
    <div class="formula">Gain = Gini(parent) − Σ (nᵢ/n)·Gini(childᵢ)</div>
    <h3>3 · 终止条件</h3>
    <ul>
      <li>节点样本全属同一类（纯节点）；</li>
      <li>样本太少或达到最大深度（防止过拟合 —— 剪枝的思想）；</li>
      <li>没有划分能降低不纯度。</li>
    </ul>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>当前数据是 XOR 型：单次线性切分永远分不开，必须递归多层；</li>
      <li>注意树每深一层，分割线的<b>作用域</b>就缩小到父节点的矩形内。</li>
    </ul>
  `,
  code: `
import random

def gini(pts):
    """基尼不纯度：两类等比例时最大（=0.5），纯节点为0"""
    n = len(pts)
    if n == 0: return 0
    p = sum(1 for q in pts if q[1] == 1) / n
    return 2 * p * (1 - p)

def best_split(points):
    """枚举所有特征阈值，返回最小加权不纯度的划分"""
    best = None
    for axis in (0, 1):                   # 特征 x / y
        vals = sorted(set(p[0] for p in points))
        for a, b in zip(vals, vals[1:]):
            t = (a + b) / 2               # 候选阈值（中点）
            L = [p for p in points if p[0] < t]
            R = [p for p in points if p[0] >= t]
            wg = (gini(L) * len(L) + gini(R) * len(R)) / len(points)
            if best is None or wg < best[0]:
                best = (wg, axis, t, L, R)
    return best

def build_tree(points, depth=0, max_depth=5):
    """递归构建树：纯节点停，否则按 best_split 切分"""
    classes = set(p[1] for p in points)
    if len(classes) == 1 or depth >= max_depth:
        label = max(classes, key=lambda c: sum(1 for p in points if p[1]==c))
        return {"leaf": True, "label": label, "points": points}
    wg, axis, t, L, R = best_split(points)
    return {
        "leaf": False, "axis": axis, "threshold": t,
        "left":  build_tree(L,  depth+1, max_depth),
        "right": build_tree(R, depth+1, max_depth),
    }

# ---------- 运行示例 ----------
random.seed(0)
pts = []
for _ in range(24):
    pts.append((random.gauss(0, 1), random.gauss(0, 1), 1))   # 正类
for _ in range(24):
    pts.append((random.gauss(0, 1), random.gauss(0, 1), 0))   # 负类
tree = build_tree(pts, max_depth=4)
print(f"训练样本: {len(pts)}  正类: {sum(1 for p in pts if p[2]==1)}  负类: {sum(1 for p in pts if p[2]==0)}")
print(f"树深度不超过 4，自动在叶节点输出多数类")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>按 <b>→</b> 单步生长一层划分，按 <b>空格</b> 连续生长直到无法再分；</li>
      <li>左侧：空间切分过程；右侧：同步生长的树结构（菱形=内部节点，圆=叶节点）；</li>
      <li>点击"随机数据"换一批点（仍为 XOR 型分布）；</li>
      <li>点击"重置树"清空划分重新开始。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>逐层单步到底，记下每一层的「训练准确率」，观察增量是否越来越小；</li>
      <li>长到第 5 层时，找出只圈住 1~2 个点的细碎区域；</li>
      <li>点「随机数据」换一批点，看树结构变化有多大。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>决策树用<b>轴平行</b>切分逼近边界，深度就是复杂度旋钮；后几层增益锐减却制造出细碎区域，正是过拟合的信号，所以需要剪枝或限深。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    const tc = env.makeCanvas({ cls: "cv-small" });
    const tctx = tc.ctx;
    env.onDestroy(() => { c.destroy(); tc.destroy(); });

    const PAD = 40;
    const MAXD = 5;
    let pts = genData();
    let root = null;
    let leaves = [];
    let done = false;
    let newNode = null;     // 最近生长的节点（高亮）
    let acc = 0;

    function genData() {
      const arr = [];
      // XOR 型：对角同色
      for (let i = 0; i < 12; i++) {
        arr.push({ x: clamp(0.22 + rand(-0.1, 0.1), 0.02, 0.98), y: clamp(0.22 + rand(-0.1, 0.1), 0.02, 0.98), cl: 0 });
        arr.push({ x: clamp(0.78 + rand(-0.1, 0.1), 0.02, 0.98), y: clamp(0.78 + rand(-0.1, 0.1), 0.02, 0.98), cl: 0 });
        arr.push({ x: clamp(0.22 + rand(-0.1, 0.1), 0.02, 0.98), y: clamp(0.78 + rand(-0.1, 0.1), 0.02, 0.98), cl: 1 });
        arr.push({ x: clamp(0.78 + rand(-0.1, 0.1), 0.02, 0.98), y: clamp(0.22 + rand(-0.1, 0.1), 0.02, 0.98), cl: 1 });
      }
      return arr;
    }

    function giniOf(ps) {
      const n = ps.length;
      if (!n) return 1;
      let c1 = 0;
      for (const p of ps) if (p.cl === 1) c1++;
      const p = c1 / n;
      return 2 * p * (1 - p);
    }

    function bestSplit(ps) {
      let best = null;
      for (const axis of [0, 1]) {
        const vals = [...new Set(ps.map(p => (axis ? p.y : p.x)))].sort((a, b) => a - b);
        for (let i = 0; i < vals.length - 1; i++) {
          const t = (vals[i] + vals[i + 1]) / 2;
          const L = ps.filter(p => (axis ? p.y : p.x) < t);
          const R = ps.filter(p => (axis ? p.y : p.x) >= t);
          const wg = (giniOf(L) * L.length + giniOf(R) * R.length) / ps.length;
          if (!best || wg < best.wg) best = { axis, t, wg, L, R };
        }
      }
      return best;
    }

    function makeLeaf(ps, depth, x0, y0, x1, y1, parent = null, side = null) {
      const c1 = ps.filter(p => p.cl === 1).length;
      return { ps, depth, x0, y0, x1, y1, leaf: true, label: c1 > ps.length / 2 ? 1 : 0, left: null, right: null, parent, side };
    }

    // 还有多少叶子在"深度未到上限 + 不纯 + 样本数够"的意义上可以继续划分。
    // 原来读数只写"可继续生长/已无法继续划分"，学生看到深度已是 5/5
    // 却还写着"可继续生长"会困惑（其实是别的浅叶子还能分），这里给出具体数量。
    function splittableCount() {
      let k = 0;
      for (const leaf of leaves) {
        if (leaf.depth >= MAXD || leaf.ps.length < 2) continue;
        if (giniOf(leaf.ps) < 1e-9) continue;
        k++;
      }
      return k;
    }

    function grow() {
      if (done) return;
      let bestLeaf = null, best = null;
      for (const leaf of leaves) {
        if (leaf.depth >= MAXD || leaf.ps.length < 2) continue;
        if (giniOf(leaf.ps) < 1e-9) continue;
        const s = bestSplit(leaf.ps);
        if (!s) continue;
        if (!best || s.wg < best.wg) { best = s; bestLeaf = leaf; }
      }
      if (!bestLeaf || !best || best.wg >= giniOf(bestLeaf.ps) - 1e-9) { done = true; return; }

      const { axis, t, L, R } = best;
      const { x0, y0, x1, y1, depth } = bestLeaf;
      const node = { axis, t, depth, leaf: false, left: null, right: null, x0, y0, x1, y1, parent: bestLeaf.parent, side: bestLeaf.side };
      node.left = makeLeaf(L, depth + 1, x0, y0, axis === 0 ? t : x1, axis === 1 ? t : y1, node, "l");
      node.right = makeLeaf(R, depth + 1, axis === 0 ? t : x0, axis === 1 ? t : y0, x1, y1, node, "r");

      // 把新内部节点链接回树（替换被划分的叶子）
      if (bestLeaf.parent) {
        if (bestLeaf.side === "l") bestLeaf.parent.left = node;
        else bestLeaf.parent.right = node;
      } else {
        root = node;
      }

      leaves.splice(leaves.indexOf(bestLeaf), 1, node.left, node.right);
      newNode = node;
      layoutTree();
    }

    /* ---- 树布局与绘制 ---- */
    let treeW = 0, treeH = 0, leafCount = 0, xOf = null, yOf = null;

    function layoutTree() {
      let counter = 0;
      (function walk(n) {
        if (n.leaf) { n.lx = counter++; return; }
        walk(n.left); walk(n.right);
        n.lx = (n.left.lx + n.right.lx) / 2;
      })(root);
      leafCount = counter;
      const pad = 26;
      const span = Math.max(leafCount - 1, 1);
      xOf = n => pad + (n.lx / span) * (tc.w - 2 * pad);
      yOf = n => 30 + n.depth * Math.min(46, (tc.h - 60) / Math.max(1, MAXD));
      treeW = tc.w; treeH = tc.h;
    }

    function drawTree() {
      const W = tc.w, H = tc.h;
      tctx.clearRect(0, 0, W, H);
      if (!root) { text(tctx, "按 → 生长第一层", W / 2, H / 2, { align: "center", color: PAL.faint, size: 11, mono: true }); return; }
      (function drawNode(n) {
        const px = xOf(n), py = yOf(n);
        if (n.left) {
          const lx = xOf(n.left), ly = yOf(n.left);
          const rx = xOf(n.right), ry = yOf(n.right);
          line(tctx, px, py + 6, lx, ly - 9, PAL.dim, 0.5, 1.2);
          line(tctx, px, py + 6, rx, ry - 9, PAL.dim, 0.5, 1.2);
          drawNode(n.left); drawNode(n.right);
        }
        if (n === newNode) {
          tctx.save();
          tctx.shadowColor = PAL.amber; tctx.shadowBlur = 14;
        }
        if (n.leaf) {
          const col = n.label === 0 ? C0 : C1;
          dot(tctx, px, py, 9, col, 1, n === newNode ? 14 : 4);
          ring(tctx, px, py, 9, "#fff", 0.35, 1);
        } else {
          tctx.save();
          tctx.strokeStyle = PAL.amber;
          tctx.lineWidth = 1.6;
          if (n === newNode) { tctx.shadowColor = PAL.amber; tctx.shadowBlur = 12; }
          tctx.beginPath();
          tctx.moveTo(px, py - 8); tctx.lineTo(px + 8, py); tctx.lineTo(px, py + 8); tctx.lineTo(px - 8, py);
          tctx.closePath(); tctx.stroke();
          tctx.restore();
          text(tctx, `${n.axis === 0 ? "x" : "y"}<${fmt(n.t, 2)}`, px, py + 18, { size: 8.5, mono: true, color: PAL.amber, align: "center" });
        }
        if (n === newNode) tctx.restore();
      })(root);
    }

    function resetTree() {
      root = makeLeaf(pts, 0, 0, 0, 1, 1);
      leaves = [root];
      done = false;
      newNode = null;
      layoutTree();
    }

    const api = {
      update(dt) {
        acc += dt;
        if (acc >= 0.4) { acc = 0; grow(); }
      },
      step() { grow(); },
      render() { draw(); drawTree(); },
      reset() { resetTree(); },
    };
    env.controls.bind(api);

    env.params.button([
      { label: "随机数据", onclick: () => { pts = genData(); resetTree(); } },
      { label: "重置树", onclick: () => resetTree(), accent: true },
    ]);

    /* ---- 主画布渲染 ---- */
    const toScreen = (x, y) => ({ x: PAD + x * (c.w - 2 * PAD), y: PAD + (1 - y) * (c.h - 2 * PAD) });

    function drawPartition(n) {
      const a = toScreen(n.x0, n.y0), b = toScreen(n.x1, n.y1);
      // 叶节点填充
      if (n.leaf) {
        const col = n.label === 0 ? C0 : C1;
        ctx.fillStyle = rgbaFromHex(col, 0.14);
        ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        return;
      }
      drawPartition(n.left);
      drawPartition(n.right);
      // 分割线
      const s = toScreen(n.axis === 0 ? n.t : n.x0, n.axis === 1 ? n.t : n.y0);
      const e = toScreen(n.axis === 0 ? n.t : n.x1, n.axis === 1 ? n.t : n.y1);
      line(ctx, s.x, s.y, e.x, e.y, "#fff", n === newNode ? 0.85 : 0.3, n === newNode ? 2 : 1.2);
    }

    function accuracy() {
      if (!root) return 0;
      let ok = 0;
      for (const p of pts) {
        let n = root;
        while (!n.leaf) n = (n.axis === 0 ? p.x : p.y) < n.t ? n.left : n.right;
        if (n.label === p.cl) ok++;
      }
      return ok / pts.length;
    }

    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.55)");
      if (root) drawPartition(root);

      for (const p of pts) {
        const s = toScreen(p.x, p.y);
        dot(ctx, s.x, s.y, 4, p.cl === 0 ? C0 : C1, 0.95, 4);
      }

      // 状态角标
      const iw = 170, ih = 60;
      panelBg(ctx, W - iw - 12, 12, iw, ih);
      text(ctx, "DECISION TREE", W - 12 - 8, 26, { size: 9, mono: true, color: PAL.faint, align: "right" });
      text(ctx, `深度 ${maxDepth(root)} · 叶 ${leaves.length}`, W - 20, 44, { size: 10, mono: true, color: PAL.amber, align: "right" });
      text(ctx, `训练准确率 ${fmt(accuracy() * 100, 0)}%`, W - 20, 60, { size: 10, mono: true, color: PAL.green, align: "right" });
    }

    function maxDepth(n) { return n.leaf ? n.depth : Math.max(maxDepth(n.left), maxDepth(n.right)); }

    function rgbaFromHex(hex, a) {
      const n = parseInt(hex.slice(1), 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    }

    function countNodes(n) { return 1 + (n.left ? countNodes(n.left) + countNodes(n.right) : 0); }

    function drawReadout() {
      const acc = accuracy();
      const total = root ? countNodes(root) : 0;
      const leafN = root ? leaves.length : 0;
      env.readout(`
        <div class="row"><span>树深度</span><b class="amber">${root ? maxDepth(root) : 0} / ${MAXD}</b></div>
        <div class="row"><span>内部节点</span><b>${total - leafN}</b></div>
        <div class="row"><span>叶节点</span><b>${leafN}</b></div>
        <div class="row"><span>训练准确率</span><b class="${acc === 1 ? "green" : "cyan"}">${fmt(acc * 100, 1)}%</b></div>
        <div class="row"><span>数据规模</span><b>${pts.length} 点 · 2 类</b></div>
        <div class="row"><span>状态</span><b class="${done ? "green" : "dim"}">${done ? "已停止生长 · 再分也降不了不纯度" : (() => { const k = splittableCount(); return k ? `可继续生长 · 还有 ${k} 个叶节点待划分` : "所有叶节点已到深度上限"; })()}</b></div>
      `);
    }
    resetTree();
    drawReadout();
    const rt = setInterval(drawReadout, 300);
    env.onDestroy(() => clearInterval(rt));
  },
};
