/* ==========================================================================
   实验 15 · 二叉搜索树 BST
   插入/删除/搜索动画 + 前中后序遍历高亮
   可靠简洁实现，对标汉诺塔体验
   ========================================================================== */

import { clamp, randi, PAL, dot, ring, line, text, drawGrid, panelBg } from "../engine.js";

export default {
  id: "bst",
  title: "二叉搜索树 BST",
  en: "Binary Search Tree",
  section: "algo",
  tags: ["树结构", "查找", "遍历"],
  summary: "插入、删除、搜索二叉搜索树，动画演示比较路径与遍历顺序。",
  hint: `插入 / 删除节点 · 遍历按钮看 <span class="k">前/中/后序</span> 访问顺序`,
  theory: `
    <h3>1 · 性质</h3>
    <div class="formula">左子树 &lt; 根 &lt; 右子树（对每个节点递归成立）</div>
    <p>中序遍历 BST 得到<b>升序序列</b> —— 这是 BST 最重要的性质之一。</p>
    <h3>2 · 操作复杂度</h3>
    <ul>
      <li>查找 / 插入：从根开始，每层比较一次，O(树高)；</li>
      <li><b>平衡树</b>（如 AVL / 红黑树）：高度 O(log n)，操作 O(log n)；</li>
      <li><b>退化树</b>（如按升序插入）：高度 O(n)，退化成链表。</li>
    </ul>
    <h3>3 · 删除的三种情况</h3>
    <ul>
      <li>叶节点：直接删除；</li>
      <li>一个孩子：让孩子顶替；</li>
      <li>两个孩子：用<b>中序后继</b>（右子树最小节点）顶替，再删掉后继。</li>
    </ul>
  `,
  code: `
class Node:
    """二叉搜索树节点"""
    def __init__(self, v):
        self.v = v
        self.left = self.right = None

def insert(root, v):
    if root is None: return Node(v)
    if v < root.v:  root.left  = insert(root.left, v)
    elif v > root.v: root.right = insert(root.right, v)
    return root

def search(root, v):
    while root and root.v != v:
        root = root.left if v < root.v else root.right
    return root is not None

def delete(root, v):
    if root is None: return None
    if v < root.v:  root.left  = delete(root.left, v)
    elif v > root.v: root.right = delete(root.right, v)
    else:
        if root.left is None: return root.right
        if root.right is None: return root.left
        nxt = root.right
        while nxt.left: nxt = nxt.left
        root.v = nxt.v
        root.right = delete(root.right, nxt.v)
    return root

def inorder(root):
    return (inorder(root.left) + [root.v] + inorder(root.right)) if root else []

# ---------- 运行示例 ----------
vals = [50, 30, 70, 20, 40, 60, 80]
root = None
for v in vals:
    root = insert(root, v)
print("插入序列:", vals)
print("中序遍历:", inorder(root))
root = delete(root, 30)
print("删除30后中序:", inorder(root))
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>用<b>数值</b>滑块设定键值，点<b>插入 / 删除 / 搜索</b>；</li>
      <li>"随机 ×5" 快速插入 5 个随机值；</li>
      <li>点<b>前序 / 中序 / 后序</b>，节点按访问顺序依次点亮；</li>
      <li>黄色=比较路径，绿色=命中，红色=删除目标。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>清空后依次插入 <b>10, 20, 30, 40, 50</b>（有序），观察树高度与节点数的关系；</li>
      <li>再清空后插入 <b>30, 10, 40, 20, 50</b>，比较此时的高度；</li>
      <li>对同一棵树跑中序遍历，确认输出是否升序。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>BST 的查找代价等于<b>树高</b>：随机插入约 O(log n)，而按有序序列插入会退化成链表、高度=节点数、退化到 O(n) —— 这正是需要 AVL / 红黑树等平衡结构的原因。中序遍历必然给出升序序列。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    /* ---- 树节点 ---- */
    function Node(v) {
      this.v = v;
      this.left = null;
      this.right = null;
      this.x = 0;
      this.y = 0;
      this.ix = 0;   // 中序编号
      this.depth = 0;
    }

    let root = null;
    let value = 42;
    let speed = 3;
    let count = 0;
    let stats = { cmp: 0, msg: "就绪" };

    /* ---- 动画系统 ---- */
    let anim = null;         // 当前动画状态
    let animAction = null;   // 待执行的动作

    /* 动作队列 */
    function queueAction(action) {
      animAction = action;
    }

    /* 找从根到目标值的路径 */
    function findPath(v) {
      const path = [];
      let n = root, cmp = 0;
      while (n) {
        cmp++;
        path.push(n);
        if (v === n.v) return { path, hit: n, cmp };
        n = v < n.v ? n.left : n.right;
      }
      return { path, hit: null, cmp };
    }

    /* 树操作 */
    function doInsert(v) {
      const nn = new Node(v);
      if (!root) { root = nn; }
      else {
        let n = root;
        while (true) {
          if (v < n.v) {
            if (!n.left) { n.left = nn; break; }
            n = n.left;
          } else if (v > n.v) {
            if (!n.right) { n.right = nn; break; }
            n = n.right;
          } else return false;
        }
      }
      relayout();
      return true;
    }

    function doDelete(v) {
      const delMsg = node => {
        if (!node.left && !node.right) return "叶节点";
        if (!node.left || !node.right) return "单孩子";
        return "双孩子";
      };
      let n = root;
      while (n && n.v !== v) { n = v < n.v ? n.left : n.right; }
      if (!n) { stats.msg = `值 ${v} 不存在`; return false; }
      stats.msg = `删除 ${v}（${delMsg(n)}）`;
      root = deleteNode(root, v);
      relayout();
      return true;
    }

    function deleteNode(node, v) {
      if (!node) return null;
      if (v < node.v) { node.left = deleteNode(node.left, v); return node; }
      if (v > node.v) { node.right = deleteNode(node.right, v); return node; }
      if (!node.left) return node.right;
      if (!node.right) return node.left;
      let succ = node.right;
      while (succ.left) succ = succ.left;
      node.v = succ.v;
      node.right = deleteNode(node.right, succ.v);
      return node;
    }

    function height(n) { return n ? 1 + Math.max(height(n.left), height(n.right)) : 0; }

    /* 重新布局：中序编号 + 坐标分配 */
    function relayout() {
      let counter = 0;
      (function ino(n) {
        if (!n) return;
        ino(n.left);
        n.ix = counter++;
        ino(n.right);
      })(root);
      count = counter;

      // 计算深度
      (function depths(n, d) {
        if (!n) return;
        n.depth = d;
        depths(n.left, d + 1);
        depths(n.right, d + 1);
      })(root, 0);

      // 分配坐标
      const pad = 50;
      const span = Math.max(count - 1, 1);
      const maxDepth = height(root);
      const cellW = (c.w - 2 * pad) / Math.max(span, 1);
      const levelH = clamp(55, 30, (c.h - 100) / Math.max(maxDepth, 1));

      (function pos(n) {
        if (!n) return;
        pos(n.left);
        n.x = pad + n.ix * cellW + cellW / 2;
        n.y = 50 + n.depth * levelH;
        pos(n.right);
      })(root);
    }

    /* 推进动画 */
    function tick(dt) {
      if (!anim) return;
      const spd = speed * 2.5;
      anim.t += dt * spd;

      if (anim.type === "traverse") {
        // 遍历高亮：按 idx 推进
        if (anim.t >= 1) {
          anim.t = 0;
          anim.idx++;
          if (anim.idx >= anim.order.length) {
            stats.msg = "遍历完成";
            anim = null;
          }
        }
        return;
      }

      const phase = anim.phase;
      if (phase === "path") {
        // 沿比较路径逐步高亮
        if (anim.t >= 1) {
          anim.t = 0;
          anim.pathIdx++;
          if (anim.pathIdx >= anim.path.length) {
            // 路径走完，进入下一步
            if (anim.action === "insert") {
              anim.phase = "appear";
            } else if (anim.action === "delete") {
              anim.phase = "remove";
            } else {
              // search
              if (anim.hit) stats.msg = `搜索 ${anim.value}：命中 ✓`;
              else stats.msg = `搜索 ${anim.value}：未找到 ✗`;
              anim.phase = "done";
            }
          }
        }
      } else if (phase === "appear") {
        if (anim.t >= 1) {
          if (doInsert(anim.value)) stats.msg = `已插入 ${anim.value}`;
          anim = null;
        }
      } else if (phase === "remove") {
        if (anim.t >= 0.5) {
          doDelete(anim.value);
          stats.msg = `已删除 ${anim.value}`;
          anim = null;
        }
      } else if (phase === "done") {
        anim = null;
      }
    }

    /* 开始动画 */
    function startAnim(action, value) {
      const { path, hit, cmp } = findPath(value);
      stats.cmp = cmp;
      if (action === "insert") {
        if (hit) { stats.msg = `值 ${value} 已存在`; return; }
        anim = { type: "action", action, value, path, pathIdx: 0, hit, t: 0, phase: "path" };
        stats.msg = `插入 ${value}：沿比较路径向下`;
      } else if (action === "search") {
        anim = { type: "action", action, value, path, pathIdx: 0, hit, t: 0, phase: "path" };
        stats.msg = `搜索 ${value}`;
      } else if (action === "delete") {
        if (!hit) { stats.msg = `值 ${value} 不存在`; return; }
        anim = { type: "action", action, value, path, pathIdx: 0, hit, t: 0, phase: "path" };
        stats.msg = `删除 ${value}`;
      }
    }

    /* 渲染 */
    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.4)");
      relayout();

      // 收集高亮信息
      const pathSet = new Set();
      let traverseIdx = -1;
      if (anim) {
        if (anim.type === "action") {
          // 高亮路径节点
          const highlightCount = anim.phase === "path"
            ? Math.min(anim.pathIdx + 1, anim.path.length)
            : anim.path.length;
          for (let i = 0; i < highlightCount; i++) pathSet.add(anim.path[i]);
        } else if (anim.type === "traverse") {
          traverseIdx = anim.idx;
        }
      }
      const isHighlighted = n => pathSet.has(n);
      const isTraverse = n => traverseIdx >= 0 && anim && anim.type === "traverse" && anim.order[traverseIdx] === n;

      // 边
      (function edges(n) {
        if (!n) return;
        if (n.left) {
          const hl = isHighlighted(n) || isHighlighted(n.left);
          line(ctx, n.x, n.y + 18, n.left.x, n.left.y - 18,
            hl ? "rgba(255,180,84,.6)" : "rgba(84,214,255,.18)",
            hl ? 2.5 : 1.5);
          edges(n.left);
        }
        if (n.right) {
          const hl = isHighlighted(n) || isHighlighted(n.right);
          line(ctx, n.x, n.y + 18, n.right.x, n.right.y - 18,
            hl ? "rgba(255,180,84,.6)" : "rgba(84,214,255,.18)",
            hl ? 2.5 : 1.5);
          edges(n.right);
        }
      })(root);

      // 节点
      (function nodes(n) {
        if (!n) return;
        nodes(n.left);
        drawNode(n, isHighlighted(n), isTraverse(n), anim && anim.action === "delete" && anim.phase === "remove" && n === anim.path[anim.path.length - 1]);
        nodes(n.right);
      })(root);

      // 状态面板
      drawStatus(W, H);
    }

    function drawNode(n, inPath, isTrav, isRemoving) {
      const r = 20;
      let col = PAL.cyan;
      let glow = 4;
      let alpha = 1;

      if (isRemoving) {
        col = PAL.red;
        glow = 20;
        alpha = 1 - anim.t;
      } else if (inPath) {
        col = PAL.amber;
        glow = 18;
      } else if (isTrav) {
        col = PAL.violet;
        glow = 14;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      if (glow > 0) {
        ctx.shadowColor = col;
        ctx.shadowBlur = glow;
      }
      // 渐变圆
      const grad = ctx.createRadialGradient(n.x - r * 0.3, n.y - r * 0.3, r * 0.1, n.x, n.y, r);
      grad.addColorStop(0, shade(col, 0.3));
      grad.addColorStop(1, col);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.25)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
      // 数值
      text(ctx, String(n.v), n.x, n.y + 4, { size: 11, mono: true, color: "#0b0f16", align: "center", weight: 700 });
    }

    // shade 辅助函数（engine.js 未导出，自己实现）
    function shade(hex, amount) {
      const n = hex.replace("#", "");
      const num = parseInt(n, 16);
      const r = clamp((num >> 16) + Math.round(255 * amount), 0, 255);
      const g = clamp(((num >> 8) & 0xff) + Math.round(255 * amount), 0, 255);
      const b = clamp((num & 0xff) + Math.round(255 * amount), 0, 255);
      return `rgb(${r},${g},${b})`;
    }

    function drawStatus(W, H) {
      const pw = 260, ph = 85;
      panelBg(ctx, W - pw - 12, H - ph - 12, pw, ph);
      text(ctx, "BST · 状态", W - 20, H - ph - 2, { size: 9, mono: true, color: PAL.faint, align: "right" });
      const ino = [];
      (function walk(n) { if (!n) return; walk(n.left); ino.push(n.v); walk(n.right); })(root);
      const depth = height(root);
      const degenerate = count > 0 && depth >= count;
      const ly = H - ph + 16;
      text(ctx, `节点: ${count}  高度: ${depth}${degenerate ? " ⚠" : ""}`, W - 20, ly, { size: 11, mono: true, color: degenerate ? PAL.red : PAL.amber, align: "right" });
      text(ctx, `比较: ${stats.cmp}  ${stats.msg}`, W - 20, ly + 18, { size: 10, mono: true, color: PAL.ink, align: "right" });
      text(ctx, `中序: ${ino.join(" ")}`, W - 20, ly + 36, { size: 10, mono: true, color: PAL.cyan, align: "right" });
      if (anim) {
        const pt = anim.type === "traverse" ? "遍历中…" :
                   anim.phase === "path" ? "↓ 比较中…" :
                   anim.phase === "appear" ? "✦ 插入中…" :
                   anim.phase === "remove" ? "✗ 删除中…" : "✓ 完成";
        text(ctx, pt, W - 20, ly + 54, { size: 10, mono: true, color: PAL.green, align: "right" });
      }
    }

    function drawReadout() {
      const ino = [];
      (function walk(n) { if (!n) return; walk(n.left); ino.push(n.v); walk(n.right); })(root);
      const depth = height(root);
      const degenerate = count > 0 && depth >= count;
      env.readout(`
        <div class="row"><span>节点数</span><b>${count}</b></div>
        <div class="row"><span>树高度</span><b class="${degenerate ? 'red' : 'amber'}">${depth}${degenerate ? ' ⚠ 退化' : ''}</b></div>
        <div class="row"><span>最近比较次数</span><b class="cyan">${stats.cmp}</b></div>
        <div class="row"><span>动画状态</span><b>${anim ? anim.action : '—'}</b></div>
        <div class="row"><span>中序遍历</span><b style="font-size:9.5px;max-width:160px;text-align:right">${ino.length ? ino.join(" ") : "（空）"}</b></div>
        <div class="row"><span>操作信息</span><b style="font-size:10px">${stats.msg}</b></div>
      `);
    }

    const api = {
      render(t) {
        tick(0.016);  // ~60fps 固定步进
        draw();
      },
      reset() {
        root = null;
        anim = null;
        count = 0;
        stats = { cmp: 0, msg: "已清空" };
      },
    };
    env.controls.bind(api);

    env.params.slider({ key: "v", label: "键值", min: 1, max: 99, step: 1, value: value, onchange: v => { value = v; } });
    env.params.slider({ key: "speed", label: "速度", min: 1, max: 8, step: 1, value: speed, onchange: v => { speed = v; } });
    env.params.button([
      { label: "插入", onclick: () => startAnim("insert", value), accent: true },
      { label: "删除", onclick: () => startAnim("delete", value) },
      { label: "搜索", onclick: () => startAnim("search", value) },
    ]);
    env.params.button({
      label: "随机 ×5",
      onclick: () => { for (let i = 0; i < 5; i++) doInsert(randi(1, 99)); stats.msg = "已插入 5 个随机值"; draw(); },
    });
    env.params.button([
      { label: "前序", onclick: () => startTraverse("pre") },
      { label: "中序", onclick: () => startTraverse("in") },
      { label: "后序", onclick: () => startTraverse("post") },
    ]);
    env.params.button([
      { label: "清空", onclick: () => api.reset() },
      { label: "示例树", onclick: () => { api.reset(); for (const v of [50, 30, 70, 20, 40, 60, 80, 35, 55]) doInsert(v); relayout(); stats.msg = "示例树就绪"; } },
    ]);

    function startTraverse(type) {
      const order = [];
      const names = { pre: "前序", in: "中序", post: "后序" };
      (function walk(n) {
        if (!n) return;
        if (type === "pre") order.push(n);
        walk(n.left);
        if (type === "in") order.push(n);
        walk(n.right);
        if (type === "post") order.push(n);
      })(root);
      if (!order.length) { stats.msg = "树为空，无法遍历"; return; }
      anim = { type: "traverse", order, idx: 0, t: 0 };
      stats.msg = `${names[type]}遍历：${order.map(n => n.v).join(" → ")}`;
      draw();
    }

    drawReadout();
    const rt = setInterval(drawReadout, 250);
    env.onDestroy(() => clearInterval(rt));

    // 初始示例树
    for (const v of [50, 30, 70, 20, 40, 60, 80, 35, 55]) doInsert(v);
    relayout();
    stats.msg = "示例树就绪：试试插入 / 删除 / 遍历";
  },
};
