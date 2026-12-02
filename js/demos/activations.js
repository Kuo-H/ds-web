/* ==========================================================================
   实验 08 · 激活函数
   绘制常用激活函数与导数，拖动探针查看任意点的取值
   ========================================================================== */

import { clamp, fmt, PAL, rgba, dot, line, text, drawGrid, panelBg } from "../engine.js";

const FNS = [
  { key: "sigmoid", name: "Sigmoid", color: PAL.cyan, fn: z => 1 / (1 + Math.exp(-z)) },
  { key: "tanh", name: "tanh", color: PAL.amber, fn: z => Math.tanh(z) },
  { key: "relu", name: "ReLU", color: PAL.green, fn: z => Math.max(0, z) },
  { key: "leaky", name: "LeakyReLU", color: PAL.violet, fn: z => Math.max(0, z) + 0.01 * Math.min(0, z) },
  { key: "gelu", name: "GELU", color: PAL.orange, fn: z => 0.5 * z * (1 + Math.tanh(Math.SQRT2 / Math.SQRT_PI * (z + 0.044715 * z * z * z))) },
  { key: "silu", name: "SiLU / Swish", color: PAL.pink, fn: z => z / (1 + Math.exp(-z)) },
];

function deriv(f, z) {
  const h = 1e-4;
  return (f(z + h) - f(z - h)) / (2 * h);
}

export default {
  id: "activations",
  title: "激活函数",
  en: "Activation Functions",
  section: "dl",
  tags: ["激活函数", "非线性", "导数"],
  summary: "对比六种激活函数及其导数，拖动探针查看任意点的斜率。",
  hint: `拖动 <span class="k">探针线</span> 查看各函数的值与导数`,
  theory: `
    <h3>1 · 为什么需要激活函数</h3>
    <p>没有非线性激活，多层网络只是线性变换的叠加 —— 再深也等价于一层。激活函数为网络注入<b>非线性表达能力</b>。</p>
    <h3>2 · 常见选择</h3>
    <ul>
      <li><b>Sigmoid</b>：σ(z) = 1/(1+e⁻ᶻ)，输出 (0,1)，历史经典；但两端饱和，梯度趋近 0（梯度消失）；</li>
      <li><b>tanh</b>：输出 (−1,1)，零中心，收敛通常快于 Sigmoid；</li>
      <li><b>ReLU</b>：max(0, z)，计算快、正区间梯度恒为 1；但负区间梯度为 0（"死亡 ReLU"）；</li>
      <li><b>LeakyReLU</b>：给负区间一个很小的斜率 α，缓解死亡问题；</li>
      <li><b>GELU / SiLU</b>：平滑近似，现代 Transformer 的默认选择。</li>
    </ul>
    <h3>3 · 导数视角</h3>
    <div class="formula">σ′(z) = σ(z)·(1 − σ(z))　　tanh′(z) = 1 − tanh²(z)</div>
    <p>反向传播沿导数传递误差：导数趋近 0 的区间会"掐断"梯度 —— 这就是 Sigmoid 饱和区的隐患。</p>
    <h3>4 · 观察要点</h3>
    <ul>
      <li>把探针拖到 Sigmoid 的两端，观察导数如何趋近 0；</li>
      <li>ReLU 在 z&lt;0 处导数为 0，LeakyReLU 则保持 α 的微小斜率。</li>
    </ul>
  `,
  code: `
import math

def sigmoid(z):  return 1 / (1 + math.exp(-z))
def tanh_fn(z):  return math.tanh(z)
def relu(z):     return max(0, z)
def leaky_relu(z, a=0.01):
    return z if z > 0 else a * z
def gelu(z):
    """GELU — Transformer 常用激活（tanh 近似）"""
    return 0.5 * z * (1 + math.tanh(
        math.sqrt(2 / math.pi) * (z + 0.044715 * z**3)))
def silu(z):
    """SiLU / Swish：平滑版 ReLU"""
    return z / (1 + math.exp(-z))

# ---------- 运行示例 ----------
for z in [-2, -1, 0, 1, 2]:
    print(f"z={z:>3d} ", end="")
    print(f"sigmoid={sigmoid(z):.4f}  tanh={tanh_fn(z):.4f}  "
          f"relu={relu(z):.4f}  leaky={leaky_relu(z):.4f}  "
          f"GELU={gelu(z):.4f}  SiLU={silu(z):.4f}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>用<b>开关</b>任意组合显示/隐藏各条曲线；</li>
      <li><b>拖动白色探针线</b>，曲线交点处出现光点，右侧列出各函数的值与导数；</li>
      <li>调节 <b>α</b>（LeakyReLU 负斜率）与 <b>温度 T</b>（Sigmoid/tanh 陡峭度），观察曲线形状变化。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>把探针拖到 z = ±5，分别记录 Sigmoid、tanh、ReLU 的导数 f′；</li>
      <li>记录 ReLU 在 z &lt; 0 处的导数值，思考「神经元死亡」是怎么发生的；</li>
      <li>调节 LeakyReLU 的 α，看它如何避免上一条的问题。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>反向传播能否把梯度传回去，取决于激活函数的<b>导数</b>：Sigmoid/tanh 在两端趋 0（梯度消失），ReLU 在负半轴恒为 0（神经元死亡），LeakyReLU 用小斜率兜底。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const X_MIN = -6, X_MAX = 6, Y_MIN = -1.6, Y_MAX = 1.6;
    let enabled = { sigmoid: true, tanh: true, relu: true, leaky: false, gelu: false, silu: false };
    let alpha = 0.05, temp = 1;
    let x0 = 1.5;
    let dragging = false;

    const fOf = key => {
      const base = FNS.find(f => f.key === key).fn;
      const t = temp;
      if (key === "sigmoid") return z => 1 / (1 + Math.exp(-z / t));
      if (key === "tanh") return z => Math.tanh(z / t);
      if (key === "leaky") return z => Math.max(0, z) + alpha * Math.min(0, z);
      return base;
    };

    const api = { render() { draw(); } };
    env.controls.bind(api);
    env.controls.setPlayable(false);

    const toggleEls = {};
    for (const f of FNS) {
      toggleEls[f.key] = env.params.toggle({ label: f.name, value: !!enabled[f.key], onchange: v => { enabled[f.key] = v; } });
    }
    env.params.slider({ key: "a", label: "α（LeakyReLU 斜率）", min: 0.01, max: 0.3, step: 0.01, value: alpha, onchange: v => { alpha = v; } });
    env.params.slider({ key: "t", label: "温度 T（Sigmoid/tanh）", min: 0.3, max: 3, step: 0.1, value: temp, onchange: v => { temp = v; } });
    env.params.button({ label: "显示全部", onclick: () => { for (const f of FNS) enabled[f.key] = true; refreshToggles(); } });

    function refreshToggles() {
      for (const f of FNS) toggleEls[f.key] && toggleEls[f.key].set(enabled[f.key]);
    }

    /* ---- 坐标映射 ---- */
    const toX = z => 48 + ((z - X_MIN) / (X_MAX - X_MIN)) * (c.w - 96);
    const toY = v => 20 + ((Y_MAX - v) / (Y_MAX - Y_MIN)) * (c.h - 40);

    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.5)");

      // 坐标轴
      ctx.strokeStyle = "rgba(139,152,171,.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(48, toY(0)); ctx.lineTo(W - 48, toY(0));
      ctx.moveTo(toX(0), 20); ctx.lineTo(toX(0), H - 20);
      ctx.stroke();
      text(ctx, "z", W - 44, toY(0) - 6, { size: 11, mono: true, color: PAL.faint, align: "right" });
      text(ctx, "f(z)", toX(0) + 6, 24, { size: 11, mono: true, color: PAL.faint });

      // 曲线
      for (const f of FNS) {
        if (!enabled[f.key]) continue;
        const fn = fOf(f.key);
        ctx.save();
        ctx.strokeStyle = f.color;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 7;
        ctx.beginPath();
        for (let i = 0; i <= 240; i++) {
          const z = X_MIN + (i / 240) * (X_MAX - X_MIN);
          const v = clamp(fn(z), Y_MIN - 0.2, Y_MAX + 0.2);
          const x = toX(z), y = toY(v);
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 探针
      const px = toX(x0);
      line(ctx, px, 20, px, H - 20, "#fff", 0.75, 1.2, [4, 4]);
      dot(ctx, px, toY(0), 4, "#fff", 1, 10);
      text(ctx, `z=${fmt(x0, 2)}`, px + 6, 26, { size: 10, mono: true, color: "#fff" });

      // 交点光点
      for (const f of FNS) {
        if (!enabled[f.key]) continue;
        const v = fOf(f.key)(x0);
        if (v < Y_MIN || v > Y_MAX) continue;
        dot(ctx, px, toY(v), 4.5, f.color, 1, 12);
      }
    }

    /* ---- 指针 ---- */
    const pos = e => {
      const r = c.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    c.canvas.addEventListener("pointerdown", e => {
      const p = pos(e);
      if (Math.abs(p.x - toX(x0)) < 24) dragging = true;
      else { x0 = clamp(X_MIN + ((p.x - 48) / (c.w - 96)) * (X_MAX - X_MIN), X_MIN, X_MAX); drawReadout(); }
    });
    c.canvas.addEventListener("pointermove", e => {
      if (!dragging) return;
      const p = pos(e);
      x0 = clamp(X_MIN + ((p.x - 48) / (c.w - 96)) * (X_MAX - X_MIN), X_MIN, X_MAX);
      drawReadout();
    });
    const up = () => { dragging = false; };
    c.canvas.addEventListener("pointerup", up);
    c.canvas.addEventListener("pointercancel", up);

    function drawReadout() {
      const rows = FNS.filter(f => enabled[f.key]).map(f => {
        const fn = fOf(f.key);
        return `<div class="row"><span style="color:${f.color}">● ${f.name}</span><b>f=${fmt(fn(x0), 4)}</b></div>
                <div class="row"><span style="color:${f.color}"></span><b class="dim">f′=${fmt(deriv(fn, x0), 4)}</b></div>`;
      }).join("");
      env.readout(`
        <div class="row"><span>探针位置 z</span><b class="amber">${fmt(x0, 2)}</b></div>
        ${rows || '<div class="row"><span>提示</span><b>请至少开启一条曲线</b></div>'}
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 300);
    env.onDestroy(() => clearInterval(rt));
  },
};
