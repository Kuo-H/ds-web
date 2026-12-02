/* ==========================================================================
   实验 11 · 注意力机制（Scaled Dot-Product Attention）
   查询与键做点积 → Softmax 得到权重 → 加权求和得到上下文
   ========================================================================== */

import { clamp, fmt, PAL, rgba, dot, ring, line, text, drawGrid, panelBg } from "../engine.js";

const TOKENS = ["我", "爱", "深度", "学习"];
const TOKEN_COLORS = ["#54d6ff", "#ffb454", "#7ee2a8", "#b48cff"];

export default {
  id: "attention",
  title: "注意力机制",
  en: "Attention Mechanism",
  section: "dl",
  tags: ["Transformer", "Softmax", "注意力"],
  summary: "让查询向量与每个键做点积、Softmax 归一化，观察注意力权重如何分配。",
  hint: `点击 <span class="k">词元</span> 切换查询 · 空格播放计算流程`,
  theory: `
    <h3>1 · 查询、键、值</h3>
    <p>注意力让模型"知道该看哪里"：<b>查询 Q</b> 问"我要找什么"，<b>键 K</b> 回答"我有什么"，<b>值 V</b> 是真正携带的信息。</p>
    <h3>2 · 缩放点积注意力</h3>
    <div class="formula">Attention(Q, K, V) = Softmax(QKᵀ / √dₖ) · V</div>
    <p>Q 与每个 K 做<b>点积</b>衡量相似度，除以 √dₖ 防止点积过大导致 Softmax 饱和；<b>Softmax</b> 把得分变成和为 1 的权重分布；最后按权重<b>加权求和</b>所有 V。</p>
    <h3>3 · 为什么重要</h3>
    <ul>
      <li>与 RNN 不同，任意两个位置可以直接交互（<b>全局依赖</b>），且可并行；</li>
      <li>"爱"查询"我"时权重集中在"我" —— 注意力矩阵揭示了词间关系；</li>
      <li>多头注意力 = 多组 Q/K/V，捕捉不同子空间的关系。</li>
    </ul>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>点击不同词元作为查询，右侧热力图中对应<b>行</b>高亮；</li>
      <li>观察权重之和恒为 1：注意力是"分配预算"而非绝对强度。</li>
    </ul>
  `,
  code: `
import math, random

def softmax(x):
    """一维 softmax：输出各分量之和为 1"""
    m = max(x)
    e = [math.exp(xi - m) for xi in x]
    s = sum(e)
    return [ei / s for ei in e]

def mat_mul(A, B):
    """矩阵乘法 A(m×n) @ B(n×p) → C(m×p)"""
    m, n, p = len(A), len(A[0]), len(B[0])
    return [[sum(A[i][k] * B[k][j] for k in range(n))
             for j in range(p)] for i in range(m)]

def scaled_dot_product_attention(Q, K, V, mask=None):
    """Scaled Dot-Product Attention —— Transformer 核心"""
    d_k = len(Q[0])
    # scores = Q @ K^T / sqrt(d_k)
    scores = mat_mul(Q, [[K[j][i] for j in range(len(K))] for i in range(len(K[0]))])
    scale = math.sqrt(d_k)
    scores = [[s / scale for s in row] for row in scores]
    if mask:
        scores = [[scores[i][j] if mask[i][j] else -1e9
                   for j in range(len(scores[0]))] for i in range(len(scores))]
    w = [softmax(row) for row in scores]
    # context = w @ V
    context = mat_mul(w, V)
    return context, w

# ---------- 运行示例 ----------
random.seed(42)
words = ["我", "爱", "深", "渊"]
E = [[random.gauss(0, 1) for _ in range(4)] for _ in range(4)]
Q = [E[1]]                              # 查询词："爱"
out, weights = scaled_dot_product_attention(Q, E, E)
print("注意力权重（查询='爱'）:")
for i, (word, w_val) in enumerate(zip(words, weights[0])):
    print(f"  {word:>4s} : {w_val:.4f}")
print(f"权重之和 = {sum(weights[0]):.6f}  (验证归一化)")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li><b>点击上方词元</b>把它设为查询（Q）；</li>
      <li>按 <b>空格</b> 播放三步流程：计算得分 → Softmax → 加权求和；按 <b>→</b> 单步；</li>
      <li>左侧：各键的注意力权重条；右侧：完整注意力矩阵热力图（当前查询行高亮）；</li>
      <li>点击"随机嵌入"更换所有词元的向量表示。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>依次把 4 个词元都设为查询，记录每次权重最高的键是哪一个；</li>
      <li>核对每一行注意力权重之和是否恒等于 1；</li>
      <li>在热力图上找出最亮的格子，解释它的含义。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>注意力就是「用相似度当权重做加权平均」：Q·K 算相关性，Softmax 归一成概率，再对 V 加权求和 —— 与词序无关，所以需要额外的位置编码。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    const hc = env.makeCanvas({ cls: "cv-small" });
    const hctx = hc.ctx;
    env.onDestroy(() => { c.destroy(); hc.destroy(); });

    const D = 4;
    let emb = randEmb();
    let qIdx = 1;
    let phase = 0;            // 0=得分, 1=softmax, 2=上下文
    let acc = 0;
    let pulse = 0;

    function randEmb() {
      return TOKENS.map(() => Array.from({ length: D }, () => (Math.random() * 2 - 1)));
    }

    function scores() {
      const q = emb[qIdx];
      return emb.map(e => {
        let s = 0;
        for (let i = 0; i < D; i++) s += q[i] * e[i];
        return s / Math.sqrt(D);
      });
    }
    function softmaxOf(s) {
      const m = Math.max(...s);
      const ex = s.map(v => Math.exp(v - m));
      const sum = ex.reduce((a, b) => a + b, 0);
      return ex.map(v => v / sum);
    }
    function context(w) {
      const out = new Array(D).fill(0);
      for (let i = 0; i < TOKENS.length; i++) {
        for (let d = 0; d < D; d++) out[d] += w[i] * emb[i][d];
      }
      return out;
    }

    const api = {
      update(dt) {
        acc += dt;
        if (acc >= 0.9) { acc = 0; advance(); }
      },
      step() { advance(); },
      render: t => { pulse = t; draw(); drawHeat(); },
      reset() { phase = 0; acc = 0; },
    };
    env.controls.bind(api);

    env.params.button({ label: "随机嵌入", onclick: () => { emb = randEmb(); }, accent: true });

    function advance() { phase = (phase + 1) % 3; }

    /* ---- 主画布 ---- */
    const pos = e => {
      const r = c.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    c.canvas.addEventListener("pointerdown", e => {
      const p = pos(e);
      const W = c.w, H = c.h;
      const chipW = 92, gap = 16;
      const startX = (W - (TOKENS.length * chipW + gap * (TOKENS.length - 1))) / 2;
      for (let i = 0; i < TOKENS.length; i++) {
        const x = startX + i * (chipW + gap);
        if (p.x > x && p.x < x + chipW && p.y > 34 && p.y < 78) {
          qIdx = i;
          phase = 0;
          return;
        }
      }
    });

    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.5)");

      // 词元 chips + 嵌入色条
      const chipW = 92, gap = 16, chipH = 44;
      const startX = (W - (TOKENS.length * chipW + gap * (TOKENS.length - 1))) / 2;
      TOKENS.forEach((tk, i) => {
        const x = startX + i * (chipW + gap);
        const active = i === qIdx;
        ctx.save();
        if (active) { ctx.shadowColor = TOKEN_COLORS[i]; ctx.shadowBlur = 14; }
        ctx.fillStyle = active ? "rgba(255,255,255,.1)" : "rgba(21,28,39,.85)";
        ctx.strokeStyle = active ? TOKEN_COLORS[i] : "rgba(34,48,67,.9)";
        ctx.lineWidth = active ? 1.6 : 1;
        ctx.beginPath();
        ctx.roundRect(x, 30, chipW, chipH, 8);
        ctx.fill(); ctx.stroke();
        ctx.restore();
        text(ctx, tk, x + 12, 48, { size: 14, font: "serif", color: active ? "#fff" : PAL.ink, weight: 600 });
        // 嵌入色条
        for (let d = 0; d < D; d++) {
          const v = clamp((emb[i][d] + 1) / 2, 0, 1);
          ctx.fillStyle = `rgba(255,255,255,${0.15 + 0.7 * v})`;
          ctx.fillRect(x + chipW - 34 + d * 8, 40, 6, 24);
        }
        if (i === qIdx) text(ctx, "Q", x + chipW - 6, 24, { size: 10, mono: true, color: TOKEN_COLORS[i], align: "right" });
      });

      // 权重条
      const s = scores();
      const w = softmaxOf(s);
      const ctxVec = context(w);
      const barX = W * 0.14, barW = W * 0.52;
      const topY = 108;
      const rowH = (H - topY - 150) / TOKENS.length;
      const showWeight = phase >= 1;
      const showScore = phase >= 0;
      TOKENS.forEach((tk, i) => {
        const y = topY + i * rowH + rowH / 2;
        // 标签
        dot(ctx, barX - 22, y, 4.5, TOKEN_COLORS[i], 1, 4);
        text(ctx, tk, barX - 10, y + 4, { size: 12, font: "serif", color: PAL.ink, align: "right", weight: 600 });
        // 得分
        if (showScore) {
          text(ctx, `s=${fmt(s[i], 2)}`, barX + barW + 12, y + 4, { size: 10, mono: true, color: PAL.dim });
        }
        // 条
        const fill = showWeight ? w[i] : 0;
        ctx.fillStyle = "rgba(21,28,39,.9)";
        ctx.fillRect(barX, y - 7, barW, 14);
        if (fill > 0.002) {
          ctx.save();
          ctx.shadowColor = TOKEN_COLORS[i];
          ctx.shadowBlur = 8;
          ctx.fillStyle = TOKEN_COLORS[i];
          ctx.fillRect(barX, y - 7, barW * fill, 14);
          ctx.restore();
        }
        if (showWeight) {
          text(ctx, `${Math.round(fill * 100)}%`, barX + barW * fill + 8, y + 4, { size: 10, mono: true, color: PAL.amber });
        }
        if (phase === 2 && w[i] > 0.3) {
          ring(ctx, barX + barW * fill + 16, y, 9, TOKEN_COLORS[i], 0.6 + 0.4 * Math.sin(pulse * 4), 1.5);
        }
      });

      // 上下文向量
      const cY = H - 92;
      text(ctx, "上下文向量 ctx = Σ wᵢ·eᵢ（加权求和）", W / 2, cY - 20, { size: 10.5, mono: true, color: PAL.faint, align: "center" });
      const sq = 34, gap2 = 14;
      const total = TOKENS.length * sq + gap2 * (TOKENS.length - 1);
      const sx = (W - total) / 2;
      ctxVec.forEach((v, d) => {
        const x = sx + d * (sq + gap2);
        const t = clamp((v + 1) / 2, 0, 1);
        ctx.fillStyle = phase === 2 ? `rgba(255,255,255,${0.2 + 0.75 * t})` : "rgba(21,28,39,.85)";
        ctx.strokeStyle = "rgba(139,152,171,.5)";
        ctx.beginPath();
        ctx.roundRect(x, cY, sq, sq, 6);
        ctx.fill();
        if (phase === 2) ctx.stroke();
        if (phase === 2) text(ctx, fmt(v, 2), x + sq / 2, cY + sq / 2 + 4, { size: 10, mono: true, color: "#0b0f16", align: "center", weight: 600 });
      });
      if (phase === 2) {
        text(ctx, "第 3 步：按权重对 V 加权求和 → 上下文向量", W / 2, cY + sq + 20, { size: 10, mono: true, color: PAL.green, align: "center" });
      } else {
        text(ctx, phase === 0 ? "第 1 步：Q·Kᵀ/√dₖ 计算得分" : "第 2 步：Softmax 归一化为权重", W / 2, cY + sq + 20, { size: 10, mono: true, color: PAL.amber, align: "center" });
      }
    }

    /* ---- 热力图 ---- */
    function drawHeat() {
      const W = hc.w, H = hc.h;
      hctx.clearRect(0, 0, W, H);
      panelBg(hctx, 8, 8, W - 16, H - 16);
      text(hctx, "ATTENTION MATRIX", 16, 26, { size: 9, mono: true, color: PAL.faint });

      const mat = TOKENS.map((_, qi) => softmaxOf(scoresOf(qi)));
      const pad = 16, top = 36;
      const size = Math.min(W - 2 * pad, H - top - 16);
      const cell = size / TOKENS.length;

      for (let r = 0; r < TOKENS.length; r++) {
        for (let cc = 0; cc < TOKENS.length; cc++) {
          const v = mat[r][cc];
          hctx.fillStyle = `rgba(255,180,84,${0.05 + v * 0.9})`;
          hctx.fillRect(pad + cc * cell, top + r * cell, cell - 1, cell - 1);
          if (r === qIdx) {
            hctx.strokeStyle = "rgba(255,255,255,.9)";
            hctx.lineWidth = 1.4;
            hctx.strokeRect(pad + cc * cell - 0.5, top + r * cell - 0.5, cell, cell);
          }
          text(hctx, fmt(v, 2), pad + cc * cell + cell / 2, top + r * cell + cell / 2 + 3,
            { size: cell > 22 ? 9 : 7, mono: true, color: v > 0.5 ? "#0b0f16" : PAL.dim, align: "center", weight: 600 });
        }
      }
      // 行列标签
      for (let i = 0; i < TOKENS.length; i++) {
        text(hctx, TOKENS[i], pad + i * cell + cell / 2, top - 8, { size: 10, font: "serif", color: i === qIdx ? PAL.amber : PAL.dim, align: "center", weight: 600 });
        text(hctx, TOKENS[i], pad - 8, top + i * cell + cell / 2 + 3, { size: 10, font: "serif", color: i === qIdx ? PAL.amber : PAL.dim, align: "right", weight: 600 });
      }
      text(hctx, "行=查询 · 列=键", 16, H - 10, { size: 8.5, mono: true, color: PAL.faint });
    }

    function scoresOf(qi) {
      const q = emb[qi];
      return emb.map(e => {
        let s = 0;
        for (let i = 0; i < D; i++) s += q[i] * e[i];
        return s / Math.sqrt(D);
      });
    }

    function drawReadout() {
      const s = scores();
      const w = softmaxOf(s);
      const ctxVec = context(w);
      env.readout(`
        <div class="row"><span>查询词元</span><b class="amber">"${TOKENS[qIdx]}"</b></div>
        <div class="row"><span>维度 d</span><b>4</b></div>
        <div class="row"><span>当前步骤</span><b class="cyan">${["1 / 3 · 算得分 Q·Kᵀ/√dₖ", "2 / 3 · Softmax 归一化", "3 / 3 · 按权重加权求和"][phase]}</b></div>
        ${TOKENS.map((tk, i) => `<div class="row"><span style="color:${TOKEN_COLORS[i]}">● ${tk}</span><b>s=${fmt(s[i], 2)} · w=${Math.round(w[i] * 100)}%</b></div>`).join("")}
        <div class="row"><span>Σ 权重</span><b class="green">${fmt(w.reduce((a, b) => a + b, 0), 3)} = 1</b></div>
        <div class="row"><span>上下文</span><b class="cyan">[${ctxVec.map(v => fmt(v, 2)).join(", ")}]</b></div>
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 250);
    env.onDestroy(() => clearInterval(rt));
  },
};
