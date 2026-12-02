/* ==========================================================================
   实验 13 · 路径规划 BFS / DFS / A*
   在自绘地图上探索最短路径，对比三种搜索策略的探索顺序
   ========================================================================== */

import { clamp, rand, randi, fmt, PAL, rgba, dot, line, text, drawGrid, panelBg } from "../engine.js";

export default {
  id: "pathfinding",
  title: "路径规划 BFS / DFS / A*",
  en: "Pathfinding",
  section: "algo",
  tags: ["图搜索", "队列/栈", "启发式"],
  summary: "自绘迷宫地图，对比三种搜索策略如何从起点铺开到终点。",
  hint: `选择工具 <span class="k">画墙</span> · <span class="k">空格</span> 开始搜索`,
  theory: `
    <h3>1 · 三种策略</h3>
    <ul>
      <li><b>BFS（广度优先）</b>：用<b>队列</b>逐层扩散，先到先扩展 —— 保证找到<b>最短路径</b>（无权图）；</li>
      <li><b>DFS（深度优先）</b>：用<b>栈</b>一条道走到黑 —— 省内存但路径通常很长；</li>
      <li><b>A*</b>：结合已走代价 g 与预估代价 h，按 f = g + h 扩展 —— 高效且保证最短（h 需可采纳）。</li>
    </ul>
    <h3>2 · 关键区别</h3>
    <div class="formula">BFS 扩展"圆"逐渐变大　　A* 扩展"被目标吸引的椭圆"</div>
    <p>观察探索区域的形状，就能直观理解为什么 A* 更快：它把搜索"拉向"目标方向。</p>
    <h3>3 · 迷宫与回溯</h3>
    <p>搜索结束时，从终点沿 <b>cameFrom</b> 指针回溯即可还原整条路径。</p>
  `,
  code: `
from collections import deque
from math import inf

def neighbors(grid, cur, rows, cols):
    """四连通邻居（上下左右），跳过墙壁"""
    r, c = cur
    for dr, dc in [(-1,0),(1,0),(0,-1),(0,1)]:
        nr, nc = r + dr, c + dc
        if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0:
            yield (nr, nc)

def bfs(grid, start, goal, rows, cols):
    """BFS 广度优先：保证找到最短路径（无权图）"""
    q = deque([start])
    came = {start: None}
    while q:
        cur = q.popleft()
        if cur == goal: break
        for nxt in neighbors(grid, cur, rows, cols):
            if nxt not in came:
                came[nxt] = cur
                q.append(nxt)
    return came

def astar(grid, start, goal, rows, cols):
    """A* 启发式搜索：f = g + h，h 用曼哈顿距离"""
    open_set = {start}
    g_score = {start: 0}
    came = {start: None}
    def h(n): return abs(n[0]-goal[0]) + abs(n[1]-goal[1])
    while open_set:
        cur = min(open_set, key=lambda n: g_score[n] + h(n))
        open_set.remove(cur)
        if cur == goal: break
        for nxt in neighbors(grid, cur, rows, cols):
            tentative_g = g_score[cur] + 1
            if tentative_g < g_score.get(nxt, inf):
                g_score[nxt] = tentative_g
                came[nxt] = cur
                open_set.add(nxt)
    return came

def reconstruct(came, goal):
    path = []; cur = goal
    while cur: path.append(cur); cur = came[cur]
    return path[::-1]

# ---------- 运行示例 ----------
rows, cols = 10, 10
grid = [[0]*cols for _ in range(rows)]
grid[3][3] = grid[3][4] = grid[3][5] = 1    # 一道墙
came = bfs(grid, (0,0), (9,9), rows, cols)
path = reconstruct(came, (9,9))
print(f"BFS 路径长度: {len(path)-1} 步")
print(f"探索格子数: {len(came)}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>选择工具：<b>画墙 / 起点 / 终点 / 擦除</b>，在网格上<b>按住拖动</b>绘制；</li>
      <li>点"随机迷宫"生成地图，或"清空"重来；</li>
      <li>选择算法后按 <b>空格</b> 播放搜索（无需先点"开始搜索"），<b>→</b> 单步扩展一格；</li>
      <li>觉得太慢/太快就拖动<b>扩展速度</b>滑块（10~200 格/秒，默认 60）；</li>
      <li>搜索结束后<b>绿色</b>显示最短路径；换算法或按 <b>R</b> 重置即可重跑同一张地图。</li>
    </ul>
    <p class="tip">默认是<b>空白地图</b>，BFS 会几乎铺满整个网格才碰到终点 —— 这本身就是"BFS 探索面积大"的直观证据。想看差别请先点"随机迷宫"。</p>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>同一张迷宫分别跑 BFS / DFS / A*，记录各自「已探索格子」数与路径长度；</li>
      <li>检查 DFS 找到的路径是否比 BFS 长；</li>
      <li>在起点与终点之间画一道只留一个缺口的墙，看 A* 的探索区域形状。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>BFS 逐层扩展，保证最短路但探索面积大；DFS 一条道走到底，快但<b>不保证最优</b>；A* 用启发式把搜索「拉」向终点，在保证最优的同时大幅减少探索量。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const COLS = 22, ROWS = 16;
    let grid = [];
    // 坐标统一为 [行, 列]。注意不能写成 [COLS-4, ROWS-4]：
    // 那样行号会变成 18 而总行数只有 16，终点落在网格外，搜索永远无法到达。
    let start = [3, 3], goal = [ROWS - 4, COLS - 4];
    let tool = "wall";          // wall | start | goal | erase
    let exploring = false;
    let explored = [];          // 顺序记录
    let frontier = [];          // 当前边界（渲染用）
    let cameFrom = null;
    let path = [];
    let steps = 0;
    let alg = "bfs";
    let acc = 0;
    let finished = false;
    // 扩展速度（格/秒）。空白地图上 BFS 从 S 到 E 要铺开 300 格以上，
    // 速度太慢会让人误以为卡住，所以做成可调，默认 60 格/秒（约 5 秒跑完）。
    let speed = 60;

    function resetGrid() {
      grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
    }
    function resetSearch() {
      explored = [];
      frontier = [];
      cameFrom = null;
      path = [];
      steps = 0;
      exploring = false;
      finished = false;
      acc = 0;
    }
    function place(tool_, r, c) {
      if (tool_ === "wall") grid[r][c] = 1;
      else if (tool_ === "erase") grid[r][c] = 0;
      else if (tool_ === "start") { start = [r, c]; }
      else if (tool_ === "goal") { goal = [r, c]; }
      resetSearch();
    }

    function genMaze() {
      resetGrid();
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if ((r === start[0] && c === start[1]) || (r === goal[0] && c === goal[1])) continue;
          if (Math.random() < 0.28) grid[r][c] = 1;
        }
      }
      // 确保起点终点附近可通行
      for (const [sr, sc] of [start, goal]) {
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const rr = sr + dr, cc = sc + dc;
          if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) grid[rr][cc] = 0;
        }
      }
      resetSearch();
    }

    function nbrs(r, c) {
      const out = [];
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && grid[rr][cc] !== 1) out.push([rr, cc]);
      }
      return out;
    }

    const key = (r, c) => r * COLS + c;

    function beginSearch() {
      resetSearch();
      exploring = true;
      cameFrom = new Map();
      cameFrom.set(key(start[0], start[1]), null);
      if (alg === "bfs") {
        frontier = [[start[0], start[1]]];
      } else if (alg === "dfs") {
        frontier = [[start[0], start[1]]];
      } else {
        frontier = [[start[0], start[1]]];
      }
      gScore = new Map();
      gScore.set(key(start[0], start[1]), 0);
    }

    let gScore = null;

    function expandOnce() {
      if (!exploring || finished) return;
      steps++;
      let cur;
      if (alg === "bfs") {
        if (!frontier.length) { finished = true; exploring = false; return; }
        cur = frontier.shift();
      } else if (alg === "dfs") {
        if (!frontier.length) { finished = true; exploring = false; return; }
        cur = frontier.pop();
      } else {
        if (!frontier.length) { finished = true; exploring = false; return; }
        // 取 f 最小
        let bi = 0, bf = Infinity;
        frontier.forEach(([r, c], i) => {
          const g = gScore.get(key(r, c)) || 0;
          const f = g + Math.hypot(r - goal[0], c - goal[1]);
          if (f < bf) { bf = f; bi = i; }
        });
        cur = frontier.splice(bi, 1)[0];
      }
      explored.push(cur);
      const [r, c] = cur;
      if (r === goal[0] && c === goal[1]) {
        // 回溯路径
        path = [];
        let p = key(r, c);
        while (p !== null) {
          path.push([Math.floor(p / COLS), p % COLS]);
          p = cameFrom.get(p);
        }
        path.reverse();
        finished = true;
        exploring = false;
        return;
      }
      for (const [nr, nc] of nbrs(r, c)) {
        const k = key(nr, nc);
        if (!cameFrom.has(k)) {
          cameFrom.set(k, key(r, c));
          if (alg === "astar") gScore.set(k, (gScore.get(key(r, c)) || 0) + 1);
          frontier.push([nr, nc]);
        }
      }
    }

    const api = {
      update(dt) {
        // 直接按「播放 / 空格」时若尚未开始搜索，就地启动。
        // 否则 exploring 一直是 false，播放完全没反应——
        // 而顶部提示文案写的正是「空格 开始搜索」。
        if (!exploring && !finished) beginSearch();
        // 每格间隔 = 1/speed 秒。原先固定 0.04 秒/格（25 格/秒），
        // 铺满 22×16 地图要十几秒，观感上像卡住了。
        const iv = 1 / speed;
        acc += dt;
        let guard = 0;
        while (acc >= iv && exploring && !finished && guard++ < 40) { acc -= iv; expandOnce(); }
        if (acc > iv * 4) acc = iv * 4;   // 切标签页回来时不要一次性暴冲
      },
      step() { if (!exploring) beginSearch(); else expandOnce(); },
      render() { draw(); },
      reset() { resetSearch(); },
    };
    env.controls.bind(api);

    env.params.select({
      label: "搜索算法", value: "bfs",
      options: [{ label: "BFS · 广度优先（队列）", value: "bfs" }, { label: "DFS · 深度优先（栈）", value: "dfs" }, { label: "A* · 启发式搜索", value: "astar" }],
      onchange: v => { alg = v; resetSearch(); },
    });
    env.params.slider({
      key: "speed", label: "扩展速度（格/秒）", min: 10, max: 200, step: 10, value: speed,
      onchange: v => { speed = v; },
    });
    const toolBtns = {};
    const setTool = t => {
      tool = t;
      for (const [k, b] of Object.entries(toolBtns)) b.classList.toggle("accent", k === t);
    };
    toolBtns.wall = env.params.button({ label: "画墙", onclick: () => setTool("wall") });
    toolBtns.erase = env.params.button({ label: "擦除", onclick: () => setTool("erase") });
    toolBtns.start = env.params.button({ label: "设起点", onclick: () => setTool("start") });
    toolBtns.goal = env.params.button({ label: "设终点", onclick: () => setTool("goal") });
    setTool("wall");
    env.params.button([
      { label: "开始搜索", onclick: () => beginSearch(), accent: true },
      { label: "随机迷宫", onclick: genMaze },
      { label: "清空地图", onclick: () => { resetGrid(); resetSearch(); } },
    ]);

    /* ---- 指针 ---- */
    const pos = e => {
      const r = c.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    let painting = false;
    const cellAt = p => {
      const cs = Math.min((c.w - 20) / COLS, (c.h - 24) / ROWS);
      const ox = (c.w - cs * COLS) / 2, oy = (c.h - cs * ROWS) / 2 + 4;
      const cc = Math.floor((p.x - ox) / cs), rr = Math.floor((p.y - oy) / cs);
      if (cc >= 0 && cc < COLS && rr >= 0 && rr < ROWS) return [rr, cc];
      return null;
    };
    c.canvas.addEventListener("pointerdown", e => {
      const cell = cellAt(pos(e));
      if (cell) { place(tool, cell[0], cell[1]); painting = true; }
      c.canvas.setPointerCapture(e.pointerId);
    });
    c.canvas.addEventListener("pointermove", e => {
      if (!painting) return;
      const cell = cellAt(pos(e));
      if (cell) place(tool, cell[0], cell[1]);
    });
    const up = () => { painting = false; };
    c.canvas.addEventListener("pointerup", up);
    c.canvas.addEventListener("pointercancel", up);

    /* ---- 渲染 ---- */
    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      const cs = Math.min((W - 20) / COLS, (H - 24) / ROWS);
      const ox = (W - cs * COLS) / 2, oy = (H - cs * ROWS) / 2 + 4;

      // 格子
      for (let r = 0; r < ROWS; r++) {
        for (let cc = 0; cc < COLS; cc++) {
          const x = ox + cc * cs, y = oy + r * cs;
          if (grid[r][cc] === 1) {
            ctx.fillStyle = "rgba(139,152,171,.32)";
            ctx.fillRect(x, y, cs, cs);
          } else {
            ctx.fillStyle = (r + cc) % 2 === 0 ? "rgba(21,28,39,.5)" : "rgba(27,36,49,.45)";
            ctx.fillRect(x, y, cs, cs);
          }
        }
      }

      // 已探索
      const exploredSet = new Set(explored.map(([r, c]) => key(r, c)));
      for (const [r, c] of explored) {
        ctx.fillStyle = "rgba(84,214,255,.28)";
        ctx.fillRect(ox + c * cs, oy + r * cs, cs, cs);
      }

      // 路径
      if (path.length > 1) {
        ctx.save();
        ctx.strokeStyle = PAL.green;
        ctx.lineWidth = Math.max(2, cs * 0.32);
        ctx.lineCap = "round";
        ctx.shadowColor = PAL.green;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        path.forEach(([r, c], i) => {
          const x = ox + c * cs + cs / 2, y = oy + r * cs + cs / 2;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.restore();
      }

      // 边界
      for (const [r, c] of frontier) {
        if (exploredSet.has(key(r, c))) continue;
        ctx.fillStyle = "rgba(255,180,84,.5)";
        ctx.fillRect(ox + c * cs + 2, oy + r * cs + 2, cs - 4, cs - 4);
      }

      // 起点 / 终点
      const marker = (r, c, color, ch) => {
        const x = ox + c * cs + cs / 2, y = oy + r * cs + cs / 2;
        ctx.save();
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x, y, cs * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#0b0f16";
        ctx.font = `600 ${Math.max(10, cs * 0.55)}px JetBrains Mono, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(ch, x, y + 1);
      };
      marker(start[0], start[1], PAL.cyan, "S");
      marker(goal[0], goal[1], PAL.amber, "E");

      // 状态
      const iw = 210, ih = 58;
      panelBg(ctx, 12, 10, iw, ih);
      text(ctx, `${alg.toUpperCase()} · SEARCH`, 20, 25, { size: 9, mono: true, color: PAL.faint });
      text(ctx, `已探索 ${explored.length} · 边界 ${frontier.length}`, 20, 41, { size: 10.5, mono: true, color: PAL.amber });
      text(ctx, path.length ? `路径 ${path.length - 1} 步 · 用时 ${steps} 步` : finished ? "无法到达" : `扩展 ${steps} 格`, 20, 57, { size: 10.5, mono: true, color: path.length ? PAL.green : PAL.ink });
    }

    function drawReadout() {
      env.readout(`
        <div class="row"><span>算法</span><b class="amber">${alg === "bfs" ? "BFS 广度优先" : alg === "dfs" ? "DFS 深度优先" : "A* 启发式"}</b></div>
        <div class="row"><span>已探索格子</span><b>${explored.length}</b></div>
        <div class="row"><span>边界（待扩展）</span><b class="cyan">${frontier.length}</b></div>
        <div class="row"><span>路径长度</span><b class="${path.length ? "green" : "dim"}">${path.length ? path.length - 1 + " 步" : "—"}</b></div>
        <div class="row"><span>扩展步数</span><b>${steps}</b></div>
        <div class="row"><span>地图大小</span><b>${COLS}×${ROWS}</b></div>
        <div class="row"><span>状态</span><b>${finished ? (path.length ? "已找到路径 ✓" : "搜索完成，无路径") : exploring ? "搜索中…" : "未开始"}</b></div>
      `);
    }
    drawReadout();
    const rt = setInterval(drawReadout, 250);
    env.onDestroy(() => clearInterval(rt));

    resetGrid();
    resetSearch();
  },
};
