/* ==========================================================================
   实验 16 · 汉诺塔（递归与分治）
   最优移动序列 = 2ⁿ − 1 步，动画演示递归分解
   ========================================================================== */

import { clamp, fmt, PAL, rgba, dot, line, text, drawGrid, panelBg } from "../engine.js";

const DISK_COLORS = ["#ffb454", "#ff8a5c", "#ff6b7a", "#b48cff", "#54d6ff", "#7ee2a8", "#ffd166"];

export default {
  id: "hanoi",
  title: "汉诺塔（递归）",
  en: "Tower of Hanoi",
  section: "algo",
  tags: ["递归", "分治", "2ⁿ"],
  summary: "看 2ⁿ−1 步的最优移动如何由递归生成，一次移动一个圆盘。",
  hint: `按 <span class="k">空格</span> 自动演示 · <span class="k">→</span> 手动下一步`,
  theory: `
    <h3>1 · 问题</h3>
    <p>三根柱子，n 个圆盘从 A 移到 C，每次只能动一个，且大圆盘永远不能压在小圆盘上。</p>
    <h3>2 · 递归分解</h3>
    <div class="formula">hanoi(n, A, C, B)：<br/>① 把上面 n−1 个从 A 移到 B（借助 C）<br/>② 把最大的从 A 移到 C<br/>③ 把 n−1 个从 B 移到 C（借助 A）</div>
    <p>移动次数满足递推 T(n) = 2·T(n−1) + 1，解出 <b>T(n) = 2ⁿ − 1</b> —— 指数爆炸的经典例子：n=64 时约 1.8×10¹⁹ 步。</p>
    <h3>3 · 与递归的关系</h3>
    <p>观察动画中的移动序列：最大的圆盘只动一次，且在正中间第 2ⁿ⁻¹ 步 —— 这正是递归"先解决子问题，再处理自己"的写照。</p>
  `,
  code: `
def hanoi(n, src, dst, via, moves=None):
    """
    汉诺塔递归解法：
    把 n 个圆盘从 src 移到 dst，via 为辅助柱
    总步数 = 2^n - 1
    """
    if moves is None: moves = []
    if n == 1:
        moves.append(f"{src} → {dst}")      # 递归基
        return moves
    hanoi(n - 1, src, via, dst, moves)      # ① 上面 n-1 个先移走
    moves.append(f"{src} → {dst}")          # ② 最大的直接移
    hanoi(n - 1, via, dst, src, moves)      # ③ 再移回来
    return moves

# ---------- 运行示例 ----------
n = 4
moves = hanoi(n, "A", "C", "B")
mid = 2 ** (n - 1) - 1
print(f"移动总次数: {len(moves)}  (理论最优 2^{n}-1 = {2**n - 1})")
print(f"第一步: {moves[0]}, 最后一步: {moves[-1]}")
print(f"第 2^{n-1}={mid+1} 步是最大圆盘移动: {moves[mid]}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>用<b>圆盘数</b>滑块调整规模（3–7）；</li>
      <li>按 <b>空格</b> 连续播放最优移动序列，按 <b>→</b> 手动执行一步；</li>
      <li>用<b>演示速度</b>滑块控制快慢（1~12 步/秒，默认 3）—— n=7 有 127 步，调快才看得完；</li>
      <li>观察：最大圆盘恰好只在序列正中间移动一次；</li>
      <li>移动次数恒等于 2ⁿ−1，右侧实时核对。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>n 取 3、4、5 各跑一遍，核对实际步数是否都等于 2ⁿ−1；</li>
      <li>观察最大的那个盘子一共移动几次、出现在序列的什么位置；</li>
      <li>只看前半段移动，判断它在解决的是哪个子问题。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>递归把 n 盘问题拆成「移 n−1 盘 → 移最大盘 → 再移 n−1 盘」：最大盘只动一次且恰在正中间，因此步数满足 T(n)=2T(n−1)+1 = 2ⁿ−1，呈指数增长。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    let n = 5;
    let pegs = [[], [], []];
    let moves = [];
    let moveIdx = 0;
    let anim = null;
    let acc = 0;
    // 演示速度（步/秒）。原来固定为每步 0.5s 动画 + 0.5s 停顿 = 1 步/秒，
    // n=7 时共 127 步要整整两分钟，实际上没人等得完。
    let speed = 3;
    const animDur = () => Math.min(0.35, 0.5 / speed);   // 动画时长随速度收缩

    function buildMoves() {
      moves = [];
      (function hanoi(k, src, dst, via) {
        if (k === 0) return;
        hanoi(k - 1, src, via, dst);
        moves.push({ from: src, to: dst, disk: k });
        hanoi(k - 1, via, dst, src);
      })(n, 0, 2, 1);
    }

    function resetAll() {
      pegs = [[], [], []];
      for (let d = n; d >= 1; d--) pegs[0].push(d);
      buildMoves();
      moveIdx = 0;
      anim = null;
      acc = 0;
    }

    function nextMove() {
      if (anim) return;
      if (moveIdx >= moves.length) return;
      const m = moves[moveIdx];
      const disk = pegs[m.from].pop();
      anim = { disk, from: m.from, to: m.to, t: 0 };
      moveIdx++;
    }

    const api = {
      update(dt) {
        if (anim) {
          anim.t += dt / animDur();
          if (anim.t >= 1) {
            pegs[anim.to].push(anim.disk);
            anim = null;
          }
        } else {
          acc += dt;
          const iv = 1 / speed;
          if (acc >= iv) { acc -= iv; nextMove(); }
        }
      },
      step() { if (!anim) nextMove(); },
      render() { draw(); },
      reset() { resetAll(); },
    };
    env.controls.bind(api);

    env.params.slider({ key: "n", label: "圆盘数 n", min: 3, max: 7, step: 1, value: n, onchange: v => { n = v; resetAll(); } });
    env.params.slider({
      key: "speed", label: "演示速度（步/秒）", min: 1, max: 12, step: 1, value: speed,
      onchange: v => { speed = v; },
    });
    env.params.button([
      { label: "重新开始", onclick: () => resetAll(), accent: true },
    ]);

    /* ---- 渲染 ---- */
    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      drawGrid(ctx, W, H, 36, "rgba(27,36,49,.5)");

      const baseY = H - 56;
      const pegX = i => W * (0.22 + 0.28 * i);
      const diskH = Math.min(22, (H - 140) / n);
      const maxW = W * 0.16;

      // 底座
      line(ctx, W * 0.08, baseY, W * 0.92, baseY, PAL.dim, 0.6, 3);
      // 柱子
      for (let i = 0; i < 3; i++) {
        line(ctx, pegX(i), baseY, pegX(i), baseY - (H - 150), PAL.dim, 0.5, 2.5);
        text(ctx, ["A", "B", "C"][i], pegX(i), baseY + 24, { size: 13, mono: true, color: PAL.ink, align: "center" });
      }

      // 圆盘
      const drawDisk = (disk, x, y, w, col) => {
        ctx.save();
        ctx.shadowColor = col;
        ctx.shadowBlur = 6;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y, w, diskH - 2, 4);
        ctx.fill();
        ctx.restore();
      };

      for (let p = 0; p < 3; p++) {
        const stack = pegs[p];
        for (let i = 0; i < stack.length; i++) {
          const disk = stack[i];
          const w = maxW * (disk / n);
          const y = baseY - diskH * (i + 1);
          drawDisk(disk, pegX(p), y, w, DISK_COLORS[disk - 1]);
        }
      }

      // 飞行中的圆盘
      if (anim) {
        const t = clamp(anim.t, 0, 1);
        const lift = t < 0.3 ? t / 0.3 : t > 0.7 ? (1 - t) / 0.3 : 1;
        const horiz = clamp((t - 0.3) / 0.4, 0, 1);
        const x = pegX(anim.from) + (pegX(anim.to) - pegX(anim.from)) * horiz;
        const topY = baseY - (H - 150) - 16;
        const y = topY - lift * 30 + (1 - lift) * 0;
        const disk = anim.disk;
        const w = maxW * (disk / n);
        // 抬升：从源柱顶到顶部
        if (t < 0.3) {
          const srcTop = baseY - diskH * (pegs[anim.from].length + 1);
          const yy = srcTop - (srcTop - topY) * (t / 0.3);
          drawDisk(disk, pegX(anim.from), yy, w, DISK_COLORS[disk - 1]);
        } else if (t >= 0.3 && t < 0.7) {
          drawDisk(disk, x, topY, w, DISK_COLORS[disk - 1]);
        } else {
          const tgtTop = baseY - diskH * (pegs[anim.to].length + 1);
          const yy = topY + (tgtTop - topY) * ((t - 0.7) / 0.3);
          drawDisk(disk, pegX(anim.to), yy, w, DISK_COLORS[disk - 1]);
        }
      }

      // 状态
      const total = moves.length;
      const iw = 230, ih = 60;
      panelBg(ctx, W - iw - 12, 12, iw, ih);
      text(ctx, "HANOI · 递归", W - 20, 26, { size: 9, mono: true, color: PAL.faint, align: "right" });
      const done = moveIdx >= total && !anim;
      text(ctx, `已移动 ${Math.min(moveIdx, total)} / ${total}`, W - 20, 42, { size: 11, mono: true, color: done ? PAL.green : PAL.amber, align: "right" });
      text(ctx, `最优 = 2^${n} − 1 = ${total}`, W - 20, 58, { size: 10, mono: true, color: PAL.ink, align: "right" });
      if (done) {
        text(ctx, "完成 ✓", W - 20, 70, { size: 11, mono: true, color: PAL.green, align: "right" });
      } else if (anim) {
        text(ctx, `${["A", "B", "C"][anim.from]} → ${["A", "B", "C"][anim.to]}`, W - 20, 70, { size: 11, mono: true, color: PAL.cyan, align: "right" });
      }
    }

    function drawReadout() {
      const total = moves.length;
      const done = moveIdx >= total && !anim;
      const cur = anim ? moves[moveIdx - 1] : moveIdx < moves.length ? moves[moveIdx] : null;
      env.readout(`
        <div class="row"><span>圆盘数 n</span><b>${n}</b></div>
        <div class="row"><span>已移动 / 总步数</span><b class="amber">${Math.min(moveIdx, total)} / ${total}</b></div>
        <div class="row"><span>理论最优 2ⁿ−1</span><b class="green">${total}</b></div>
        <div class="row"><span>下一移动</span><b class="cyan">${cur ? `${["A", "B", "C"][cur.from]} → ${["A", "B", "C"][cur.to]}（盘 ${cur.disk}）` : "—"}</b></div>
        <div class="row"><span>各柱盘数</span><b>A:${pegs[0].length} B:${pegs[1].length} C:${pegs[2].length}</b></div>
        <div class="row"><span>状态</span><b class="${done ? "green" : "amber"}">${done ? "全部完成 ✓" : "演示中…"}</b></div>
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 200);
    env.onDestroy(() => clearInterval(rt));

    resetAll();
  },
};
