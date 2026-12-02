/* ==========================================================================
   实验 14 · 栈与队列
   两种基础线性结构的入/出操作动画与"先进后出/先进先出"对比
   ========================================================================== */

import { clamp, fmt, PAL, rgba, dot, line, text, drawGrid, panelBg } from "../engine.js";

export default {
  id: "stack-queue",
  title: "栈与队列",
  en: "Stack & Queue",
  section: "algo",
  tags: ["数据结构", "LIFO/FIFO", "ADT"],
  summary: "亲手入栈出栈、入队出队，体会 LIFO 与 FIFO 两种存取顺序。",
  hint: `切换 <span class="k">栈/队列</span> 对比 · <span class="k">空格</span> 或「自动演示」一键观察`,
  theory: `
    <h3>1 · 栈 Stack（后进先出 LIFO）</h3>
    <p>只能在一端（栈顶）操作：<b>push 入栈</b>、<b>pop 出栈</b>、<b>peek 看栈顶</b>。像一摞盘子 —— 最后放上去的最先拿走。</p>
    <p>经典应用：函数调用栈、括号匹配、浏览器的后退、表达式求值。</p>
    <h3>2 · 队列 Queue（先进先出 FIFO）</h3>
    <p>队尾入、队首出：<b>enqueue 入队</b>、<b>dequeue 出队</b>。像排队买票 —— 先来的先走。</p>
    <p>经典应用：任务调度、消息队列、BFS 的遍历顺序、打印机缓冲。</p>
    <h3>3 · 对比</h3>
    <div class="formula">栈：后进先出（Last In First Out）<br/>队列：先进先出（First In First Out）</div>
    <p>同样的插入序列，两种结构的删除顺序完全相反 —— 选择哪种取决于"谁该先被处理"。</p>
  `,
  code: `
# ========== 栈（LIFO：后进先出）==========
stack = []
ops = []
def push(x):
    stack.append(x)
    ops.append(f"push({x})")
def pop():
    if not stack:
        ops.append("pop() → 空栈！")
        return None
    x = stack.pop()
    ops.append(f"pop() → {x}")
    return x

push(10); push(20); push(30)
print("当前栈:", stack)     # [10, 20, 30]
pop()                         # → 30
pop()                         # → 20
print("出栈后:", stack)       # [10]

# ========== 队列（FIFO：先进先出）==========
from collections import deque
q = deque()
def enqueue(x):
    q.append(x)
def dequeue():
    if not q:
        print("dequeue() → 空队列！")
        return None
    print(f"dequeue() → {q.popleft()}")

enqueue(10); enqueue(20); enqueue(30)
dequeue()      # → 10
dequeue()      # → 20
print("剩余队列:", list(q))  # [30]

# ========== 两个栈实现队列（经典面试题）==========
class Queue:
    def __init__(self):
        self.s_in, self.s_out = [], []
    def push(self, x):
        self.s_in.append(x)
    def pop(self):
        if not self.s_out:
            while self.s_in:
                self.s_out.append(self.s_in.pop())
        return self.s_out.pop() if self.s_out else None

q2 = Queue()
q2.push(1); q2.push(2); q2.push(3)
print("双栈队列出队顺序:", [q2.pop(), q2.pop(), q2.pop()])  # [1, 2, 3]
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>拖动<b>数值</b>滑块设定要操作的元素，点<b>入栈/入队</b>与<b>出栈/出队</b>；</li>
      <li>点<b>自动演示 / 停止</b>或按<b>空格</b>播放一组脚本化操作序列（再点一次即停）；</li>
      <li>在<b>栈</b>与<b>队列</b>模式下各跑一遍，对比删除顺序；</li>
      <li>容量 8：满了会提示溢出，空了出栈/出队会提示下溢。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>栈模式下依次入 1、2、3 再全部弹出，抄下弹出顺序；</li>
      <li>切到队列模式重复一次，对比两组顺序；</li>
      <li>连续入 9 个元素触发溢出，再连续弹空触发下溢。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>同样的线性存储，<b>取出端不同</b>就决定了行为：栈从尾部取（LIFO，得 3,2,1），队列从头部取（FIFO，得 1,2,3）。栈天然对应递归与回溯，队列对应 BFS 与任务排队。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const CAP = 8;
    let mode = "stack";         // stack | queue
    let items = [];
    let value = 42;
    let ops = [];               // 动画中的操作
    let history = [];
    let msg = "就绪";
    // 自动演示脚本改成"由帧循环驱动"，不再用 setInterval：
    // 旧写法在切换实验后 interval 不会被清理，会继续操作已销毁的实验状态。
    let script = [];
    let scriptT = 0;
    const SCRIPT_IV = 0.42;     // 每步间隔（秒）

    function pushVal(v) {
      if (items.length >= CAP) { msg = "溢出！容量已满"; return; }
      items.push(v);
      ops.push({ kind: "push", value: v, t: 0 });
      history.unshift(`${mode === "stack" ? "入栈" : "入队"} ${v}`);
      history = history.slice(0, 6);
      msg = `已${mode === "stack" ? "入栈" : "入队"} ${v}`;
    }
    function popVal() {
      if (!items.length) { msg = "下溢！结构为空"; return; }
      // 栈：从尾部弹出（LIFO）；队列：必须从头部弹出（FIFO）。
      // 原实现两种模式都用 items.pop()，队列也表现为「后进先出」，
      // 而绘制层与读数却按队首显示，导致自相矛盾，
      // 「栈 vs 队列」这个实验的核心对比结论完全是错的。
      const isStack = mode === "stack";
      const v = isStack ? items[items.length - 1] : items[0];
      if (isStack) items.pop(); else items.shift();
      ops.push({ kind: "pop", value: v, t: 0 });
      history.unshift(`${mode === "stack" ? "出栈" : "出队"} ${v}`);
      history = history.slice(0, 6);
      msg = `已${mode === "stack" ? "出栈" : "出队"} ${v}`;
    }

    function autoRun() {
      if (script.length) { script = []; msg = "已停止自动演示"; return; }
      script = mode === "stack"
        ? ["p12", "p25", "p7", "p18", "o", "o", "p9", "p31", "p6", "o", "o", "o"]
        : ["p3", "p7", "p9", "p2", "o", "o", "p5", "p11", "p8", "o", "o", "o"];
      scriptT = 0;
    }

    // 动画与脚本推进都放在这里，由 render(t) 每帧调用。
    // 关键：绝不能放进 api.update()——update() 只在「播放」状态下被调用，
    // 而入栈/出栈是按钮触发的，结果就是学生点了按钮却永远看不到飞行动画，
    // 且 ops 里的动画条目 t 永远为 0、永不出队，会无限堆积。
    function tick(dt) {
      for (const op of ops) op.t += dt / 0.28;
      ops = ops.filter(op => op.t < 1);
      if (script.length) {
        scriptT += dt;
        let guard = 0;
        while (script.length && scriptT >= SCRIPT_IV && guard++ < 4) {
          scriptT -= SCRIPT_IV;
          const s = script.shift();
          if (s[0] === "p") pushVal(+s.slice(1)); else popVal();
        }
      }
    }

    let lastT = null;
    const api = {
      // 播放键 = 启动自动演示（脚本跑完会自动再来一轮，便于反复观察）
      update() { if (!script.length) autoRun(); },
      render(t) {
        const dt = lastT === null ? 0 : Math.min(0.05, t - lastT);
        lastT = t;
        tick(dt);
        draw();
      },
      reset() {
        items = [];
        ops = [];
        history = [];
        script = [];
        msg = "已清空";
      },
    };
    env.controls.bind(api);

    env.params.select({
      label: "结构类型", value: "stack",
      options: [{ label: "栈 Stack（后进先出）", value: "stack" }, { label: "队列 Queue（先进先出）", value: "queue" }],
      onchange: v => { mode = v; api.reset(); },
    });
    env.params.slider({ key: "v", label: "数值", min: 0, max: 99, step: 1, value: value, onchange: v => { value = v; } });
    env.params.button([
      { label: mode === "stack" ? "入栈 push" : "入队 enqueue", onclick: () => pushVal(value), accent: true },
      { label: mode === "stack" ? "出栈 pop" : "出队 dequeue", onclick: () => popVal() },
    ]);
    env.params.button([
      { label: "自动演示 / 停止", onclick: autoRun },
      { label: "清空", onclick: () => api.reset() },
    ]);

    /* ---- 渲染 ---- */
    function cardPos(i) {
      const W = c.w, H = c.h;
      const cw = 96, ch = 34, gap = 8;
      if (mode === "stack") {
        const bottom = H - 64;
        const y = bottom - i * (ch + gap) - ch;
        return { x: W / 2 - cw / 2, y, w: cw, h: ch };
      } else {
        const total = CAP * (cw + gap) - gap;
        const x = W / 2 - total / 2 + i * (cw + gap);
        return { x, y: H / 2 - ch / 2 - 10, w: cw, h: ch };
      }
    }

    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.5)");

      // 容量槽位
      const slotColor = "rgba(27,36,49,.75)";
      for (let i = 0; i < CAP; i++) {
        const p = cardPos(i);
        ctx.strokeStyle = i < items.length ? "transparent" : "rgba(34,48,67,.8)";
        ctx.fillStyle = i < items.length ? "transparent" : slotColor;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 6);
        ctx.fill(); ctx.stroke();
        ctx.setLineDash([]);
      }

      // 元素卡片
      items.forEach((v, i) => {
        const p = cardPos(i);
        const isTop = mode === "stack" ? i === items.length - 1 : i === 0;
        ctx.save();
        if (isTop) { ctx.shadowColor = PAL.amber; ctx.shadowBlur = 10; }
        ctx.fillStyle = isTop ? "rgba(255,180,84,.16)" : "rgba(21,28,39,.95)";
        ctx.strokeStyle = isTop ? PAL.amber : "rgba(84,214,255,.6)";
        ctx.lineWidth = isTop ? 1.6 : 1;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 6);
        ctx.fill(); ctx.stroke();
        ctx.restore();
        text(ctx, String(v), p.x + p.w / 2, p.y + p.h / 2 + 4, { size: 14, mono: true, color: "#fff", align: "center", weight: 600 });
      });

      // 结构标签
      if (mode === "stack") {
        text(ctx, "栈顶 TOP", cardPos(Math.max(0, items.length - 1)).x + 96 + 12, cardPos(Math.max(0, items.length - 1)).y + 18, { size: 10, mono: true, color: PAL.amber });
        text(ctx, "栈底", W / 2, H - 30, { size: 10, mono: true, color: PAL.faint, align: "center" });
        // 箭头
        const a = cardPos(Math.max(0, items.length - 1));
        line(ctx, a.x + a.w + 6, a.y + 12, a.x + a.w + 6, a.y + 30, PAL.amber, 0.7, 1.4);
        ctx.fillStyle = PAL.amber;
        ctx.beginPath();
        ctx.moveTo(a.x + a.w + 6, a.y + 30); ctx.lineTo(a.x + a.w + 2, a.y + 22); ctx.lineTo(a.x + a.w + 10, a.y + 22);
        ctx.fill();
      } else {
        text(ctx, "队尾 ← 入队", W - 40, H / 2 - 10 - 26, { size: 10, mono: true, color: PAL.cyan, align: "right" });
        text(ctx, "出队 → 队首", 40, H / 2 - 10 - 26, { size: 10, mono: true, color: PAL.amber });
      }

      // 飞行中的卡片（最近一次操作动画）
      for (const op of ops) {
        const idx = op.kind === "push" ? Math.max(0, items.length - 1) : (mode === "stack" ? Math.max(0, items.length) : 0);
        const p = cardPos(idx);
        const t = clamp(op.t, 0, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        if (op.kind === "push") {
          ctx.save();
          ctx.globalAlpha = t;
          ctx.translate(p.x, p.y - (1 - ease) * 46);
          ctx.fillStyle = "rgba(255,180,84,.3)";
          ctx.strokeStyle = PAL.amber;
          ctx.beginPath();
          ctx.roundRect(0, 0, p.w, p.h, 6);
          ctx.fill(); ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = 1 - t;
          const dx = mode === "stack" ? 0 : -(1 - ease) * 90;
          const dy = mode === "stack" ? -ease * 40 : 0;
          ctx.translate(p.x + dx, p.y + dy);
          ctx.fillStyle = "rgba(255,107,122,.25)";
          ctx.strokeStyle = PAL.red;
          ctx.beginPath();
          ctx.roundRect(0, 0, p.w, p.h, 6);
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }

      // 消息
      panelBg(ctx, 12, 10, Math.min(320, W - 24), 30);
      text(ctx, msg, 22, 29, { size: 11, mono: true, color: PAL.amber });
    }

    function drawReadout() {
      const top = mode === "stack" ? items[items.length - 1] : items[0];
      env.readout(`
        <div class="row"><span>结构</span><b class="amber">${mode === "stack" ? "栈（LIFO）" : "队列（FIFO）"}</b></div>
        <div class="row"><span>元素数量</span><b>${items.length} / ${CAP}</b></div>
        <div class="row"><span>${mode === "stack" ? "栈顶" : "队首"}元素</span><b class="cyan">${top !== undefined ? top : "（空）"}</b></div>
        <div class="row"><span>最近操作</span><b>${msg}</b></div>
        ${history.length ? history.map(h => `<div class="row" style="opacity:.75"><span></span><b style="font-size:10px">${h}</b></div>`).join("") : '<div class="row"><span></span><b style="font-size:10px">暂无操作记录</b></div>'}
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 200);
    env.onDestroy(() => clearInterval(rt));
  },
};
