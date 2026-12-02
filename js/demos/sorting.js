/* ==========================================================================
   实验 12 · 排序算法可视化
   冒泡 / 选择 / 插入 / 快速 / 归并 / 堆 —— 六种排序逐步演示 + Python 代码高亮
   ========================================================================== */

import { clamp, rand, randi, fmt, PAL, rgba, dot, line, text, drawGrid, panelBg } from "../engine.js";

/* ---- 各算法的 Python 代码（行号与 S.setLine() 对应） ---- */
const CODES = {
  bubble: [
    "def bubble_sort(a):",
    "    n = len(a)",
    "    for i in range(n - 1):",
    "        for j in range(n - 1 - i):",
    "            if a[j] > a[j + 1]:",
    "                a[j], a[j+1] = a[j+1], a[j]",
    "        # 第 i+1 轮结束：最大值已冒泡到末尾",
    "    return a",
  ],
  select: [
    "def selection_sort(a):",
    "    n = len(a)",
    "    for i in range(n - 1):",
    "        m = i",
    "        for j in range(i + 1, n):",
    "            if a[j] < a[m]:",
    "                m = j",
    "        a[i], a[m] = a[m], a[i]",
    "    return a",
  ],
  insert: [
    "def insertion_sort(a):",
    "    n = len(a)",
    "    for i in range(1, n):",
    "        j = i",
    "        while j > 0 and a[j] < a[j - 1]:",
    "            a[j], a[j-1] = a[j-1], a[j]   # 向左冒泡",
    "            j -= 1",
    "    return a",
  ],
  quick: [
    "def quick_sort(a, lo=0, hi=None):",
    "    if lo >= hi: return",
    "    p = partition(a, lo, hi)      # 基准就位",
    "    quick_sort(a, lo, p - 1)",
    "    quick_sort(a, p + 1, hi)",
    "",
    "def partition(a, lo, hi):         # Lomuto",
    "    i = lo - 1",
    "    for j in range(lo, hi):",
    "        if a[j] < a[hi]:          # 与基准比较",
    "            i += 1",
    "            a[i], a[j] = a[j], a[i]",
    "    a[i+1], a[hi] = a[hi], a[i+1] # 基准归位",
    "    return i + 1",
  ],
  merge: [
    "def merge_sort(a):",
    "    if len(a) <= 1: return a",
    "    mid = len(a) // 2",
    "    L = merge_sort(a[:mid])",
    "    R = merge_sort(a[mid:])",
    "    return merge(L, R)",
    "",
    "def merge(L, R):",
    "    res = []",
    "    while L and R:",
    "        if L[0] < R[0]:",
    "            res.append(L.pop(0))",
    "        else:",
    "            res.append(R.pop(0))",
    "    res += L + R",
    "    return res",
  ],
  heap: [
    "def heap_sort(a):",
    "    n = len(a)",
    "    for i in range(n // 2 - 1, -1, -1):",
    "        heapify(a, n, i)          # 建堆",
    "    for i in range(n - 1, 0, -1):",
    "        a[0], a[i] = a[i], a[0]   # 堆顶换到末尾",
    "        heapify(a, i, 0)",
    "",
    "def heapify(a, n, i):             # 向下调整",
    "    largest = i",
    "    l, r = 2 * i + 1, 2 * i + 2",
    "    if l < n and a[l] > a[largest]: largest = l",
    "    if r < n and a[r] > a[largest]: largest = r",
    "    if largest != i:",
    "        a[i], a[largest] = a[largest], a[i]",
    "        heapify(a, n, largest)",
  ],
};

/* ---- 生成器 ---- */
function* bubbleGen(A, S) {
  const n = A.length;
  S.setLine(1);
  yield;
  for (let i = 0; i < n - 1; i++) {
    S.setLine(3);
    for (let j = 0; j < n - 1 - i; j++) {
      S.setLine(4); S.setMsg(`比较 A[${j}] 与 A[${j + 1}]`); S.setCmp(j, j + 1);
      yield;
      if (A[j] > A[j + 1]) {
        S.setLine(5); S.setMsg(`A[${j}] > A[${j + 1}]，交换`); S.setSwap(j, j + 1);
        yield;
      }
    }
    S.setLine(6); S.setMsg(`第 ${i + 1} 轮结束：A[${n - 1 - i}] 已就位`); S.markRange(n - 1 - i, n);
    yield;
  }
  S.markRange(0, n);
  S.setMsg("排序完成 ✓");
  S.done = true;
  yield;
}

function* selectGen(A, S) {
  const n = A.length;
  S.setLine(1);
  yield;
  for (let i = 0; i < n - 1; i++) {
    S.setLine(3); S.setMsg(`在第 ${i}..${n - 1} 中找最小值`); S.setRange(i, n);
    yield;
    let m = i;
    for (let j = i + 1; j < n; j++) {
      S.setLine(5); S.setCmp(j, m);
      yield;
      if (A[j] < A[m]) {
        S.setLine(6); S.setMsg(`A[${j}] 更小，更新最小位置`);
        m = j;
        yield;
      }
    }
    S.setLine(7); S.setMsg(`交换 A[${i}] ↔ A[${m}]`); S.setSwap(i, m);
    yield;
    S.markRange(0, i + 1);
    S.setMsg(`前缀 [0..${i}] 已排序`);
    yield;
  }
  S.markRange(0, n);
  S.setMsg("排序完成 ✓");
  S.done = true;
  yield;
}

function* insertGen(A, S) {
  const n = A.length;
  S.setLine(1);
  yield;
  for (let i = 1; i < n; i++) {
    S.setLine(3); S.setMsg(`取 A[${i}] = ${fmt(A[i], 2)} 向左插入`);
    yield;
    let j = i;
    S.setLine(4);
    while (j > 0) {
      S.setCmp(j, j - 1);
      yield;
      if (A[j] >= A[j - 1]) break;
      S.setLine(5); S.setMsg(`A[${j}] < A[${j - 1}]，左移一位`); S.setSwap(j, j - 1);
      yield;
      S.setLine(6);
      j--;
    }
    S.markRange(0, i + 1);
    S.setMsg(`[0..${i}] 有序`);
    yield;
  }
  S.markRange(0, n);
  S.setMsg("排序完成 ✓");
  S.done = true;
  yield;
}

function* partitionGen(A, S, lo, hi) {
  S.setLine(8); S.setMsg(`划分 [${lo}..${hi}]，基准 A[${hi}]`);
  S.setRange(lo, hi); S.setPivot(hi);
  yield;
  let i = lo - 1;
  for (let j = lo; j < hi; j++) {
    S.setLine(9); S.setCmp(j, hi);
    yield;
    if (A[j] < A[hi]) {
      S.setLine(10);
      yield;
      i++;
      S.setLine(11); S.setSwap(i, j);
      yield;
    }
  }
  S.setLine(12); S.setSwap(i + 1, hi);
  yield;
  return i + 1;
}

function* quickGen(A, S, lo, hi) {
  if (lo >= hi) {
    if (lo === hi) S.markRange(lo, lo + 1);
    return;
  }
  S.setLine(0); S.setMsg(`quick_sort(${lo}, ${hi})`);
  yield;
  const p = yield* partitionGen(A, S, lo, hi);
  S.markRange(p, p + 1);
  S.setLine(2); S.setMsg(`基准 A[${p}] 已就位`);
  yield;
  S.setLine(3);
  yield* quickGen(A, S, lo, p - 1);
  S.setLine(4);
  yield* quickGen(A, S, p + 1, hi);
  S.done = true;
  yield;
}

function* mergeGen(A, S, lo, hi) {
  if (hi - lo <= 1) return;
  const mid = (lo + hi) >> 1;
  yield* mergeGen(A, S, lo, mid);
  yield* mergeGen(A, S, mid, hi);
  S.setLine(2); S.setMsg(`归并 [${lo}..${mid - 1}] 与 [${mid}..${hi - 1}]`);
  S.setRange(lo, hi);
  yield;
  const L = A.slice(lo, mid), R = A.slice(mid, hi);
  let i = 0, j = 0, k = lo;
  while (i < L.length && j < R.length) {
    S.setLine(10); S.setCmp(lo + i, mid + j);
    yield;
    if (L[i] <= R[j]) {
      S.setLine(11); S.setMsg(`取左侧 ${fmt(L[i], 2)} 写入 A[${k}]`); A[k] = L[i]; i++;
    } else {
      S.setLine(13); S.setMsg(`取右侧 ${fmt(R[j], 2)} 写入 A[${k}]`); A[k] = R[j]; j++;
    }
    k++;
    yield;
  }
  while (i < L.length) { A[k] = L[i]; i++; k++; }
  while (j < R.length) { A[k] = R[j]; j++; k++; }
  S.markRange(lo, hi);
  S.setMsg(`[${lo}..${hi - 1}] 归并完成`);
  yield;
}

function* heapifyGen(A, S, n, i) {
  S.setLine(9);
  yield;
  let largest = i;
  const l = 2 * i + 1, r = 2 * i + 2;
  S.setLine(10);
  if (l < n) {
    S.setLine(12); S.setCmp(l, largest);
    yield;
    if (A[l] > A[largest]) { largest = l; S.setMsg(`左子更大，largest=${l}`); }
  }
  if (r < n) {
    S.setLine(13); S.setCmp(r, largest);
    yield;
    if (A[r] > A[largest]) { largest = r; S.setMsg(`右子更大，largest=${r}`); }
  }
  if (largest !== i) {
    S.setLine(15); S.setMsg(`A[${largest}] 更大，交换后继续下沉`); S.setSwap(i, largest);
    yield;
    yield* heapifyGen(A, S, n, largest);
  }
}

function* heapGen(A, S) {
  const n = A.length;
  S.setLine(1); S.setMsg(`n = ${n}，开始建堆`);
  yield;
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    S.setLine(3); S.setMsg(`自底向上 heapify(${i})`);
    yield;
    yield* heapifyGen(A, S, n, i);
  }
  S.setMsg("大顶堆构建完成，堆顶为最大值");
  yield;
  for (let i = n - 1; i > 0; i--) {
    S.setLine(5); S.setMsg(`堆顶 A[0] 与 A[${i}] 交换`);
    S.setSwap(0, i);
    yield;
    S.markRange(i, n);
    S.setLine(6); S.setMsg(`对堆 [0..${i - 1}] 重新调整`);
    yield;
    yield* heapifyGen(A, S, i, 0);
  }
  S.markRange(0, n);
  S.setMsg("排序完成 ✓");
  S.done = true;
  yield;
}

const GENS = {
  bubble: { name: "冒泡排序", gen: bubbleGen, code: CODES.bubble },
  select: { name: "选择排序", gen: selectGen, code: CODES.select },
  insert: { name: "插入排序", gen: insertGen, code: CODES.insert },
  quick: { name: "快速排序", gen: quickGen, code: CODES.quick },
  merge: { name: "归并排序", gen: mergeGen, code: CODES.merge },
  heap: { name: "堆排序", gen: heapGen, code: CODES.heap },
};

export default {
  id: "sorting",
  title: "排序算法可视化",
  en: "Sorting Algorithms",
  section: "algo",
  tags: ["排序", "分治", "复杂度"],
  summary: "六种经典排序逐步执行，比较次数、交换次数与代码行同步高亮。",
  hint: `选择算法 · <span class="k">空格</span> 播放 <span class="k">→</span> 单步 · 代码同步高亮`,
  theory: `
    <h3>1 · 复杂度对比</h3>
    <div class="formula">冒泡/选择/插入：O(n²)　　快速/归并/堆：O(n·log n)</div>
    <ul>
      <li><b>冒泡</b>：相邻比较交换，最大元素逐轮"冒"到末尾；</li>
      <li><b>选择</b>：每轮选出剩余最小值放到前缀 —— 交换次数最少（≤ n）；</li>
      <li><b>插入</b>：把当前元素向左插入有序前缀 —— 对近乎有序数据接近 O(n)；</li>
      <li><b>快速</b>：分治 + 基准划分，平均最快；最坏（已有序）退化为 O(n²)；</li>
      <li><b>归并</b>：稳定的分治，需要 O(n) 额外空间；</li>
      <li><b>堆</b>：用大顶堆反复取出最大值，原地完成。</li>
    </ul>
    <h3>2 · 稳定性</h3>
    <p>相等元素的相对顺序保持不变称为<b>稳定</b>：冒泡、插入、归并稳定；选择、快速、堆不稳定。</p>
    <h3>3 · 观察要点</h3>
    <ul>
      <li>对比冒泡与选择：冒泡交换频繁，选择几乎只在每轮末尾交换一次；</li>
      <li>快速排序的紫色基准点：每次划分后基准立即"就位"（绿色）；</li>
      <li>归并排序的绿色区段：两两合并，区段从小到大逐渐连成整条。</li>
    </ul>
  `,
  code: `
# -*- coding: utf-8 -*-
"""六种经典排序算法：冒泡 / 选择 / 插入 / 快速 / 归并 / 堆"""
import random

# ────────────── 基础工具 ──────────────
def swap(a, i, j): a[i], a[j] = a[j], a[i]

# ────────────── 六种排序 ──────────────
def bubble_sort(a):
    n = len(a)
    for i in range(n - 1):
        for j in range(n - 1 - i):
            if a[j] > a[j + 1]:
                swap(a, j, j + 1)       # 相邻比较，逆序则交换
        # 第 i+1 轮结束：最大值已冒泡到末尾
    return a

def selection_sort(a):
    n = len(a)
    for i in range(n - 1):
        m = i
        for j in range(i + 1, n):
            if a[j] < a[m]: m = j     # 找剩余最小值位置
        swap(a, i, m)                 # 一次交换到位
    return a

def insertion_sort(a):
    n = len(a)
    for i in range(1, n):
        j = i
        while j > 0 and a[j] < a[j - 1]:
            swap(a, j, j - 1)         # 向左冒泡
            j -= 1
    return a

def quick_sort(a, lo=0, hi=None):
    if hi is None: hi = len(a) - 1
    if lo >= hi: return a
    p = partition(a, lo, hi)          # 基准就位
    quick_sort(a, lo, p - 1)          # 递归左半
    quick_sort(a, p + 1, hi)          # 递归右半
    return a

def partition(a, lo, hi):           # Lomuto 划分
    i = lo - 1
    for j in range(lo, hi):
        if a[j] < a[hi]:            # 与基准比较
            i += 1
            swap(a, i, j)
    swap(a, i + 1, hi)              # 基准归位
    return i + 1

def merge_sort(a):
    if len(a) <= 1: return a
    mid = len(a) // 2
    L = merge_sort(a[:mid])
    R = merge_sort(a[mid:])
    return merge(L, R)

def merge(L, R):
    res = []
    while L and R:
        if L[0] <= R[0]: res.append(L.pop(0))
        else:             res.append(R.pop(0))
    return res + L + R               # 拼接残余

def heap_sort(a):
    n = len(a)
    def heapify(n, i):
        largest = i
        l, r = 2*i+1, 2*i+2
        if l < n and a[l] > a[largest]: largest = l
        if r < n and a[r] > a[largest]: largest = r
        if largest != i:
            swap(a, i, largest)
            heapify(n, largest)
    for i in range(n // 2 - 1, -1, -1): heapify(n, i)   # 建堆
    for i in range(n - 1, 0, -1):
        swap(a, 0, i)                # 堆顶换到末尾
        heapify(i, 0)                # 重新调整
    return a

# ────────────── 运行示例 ──────────────
if __name__ == "__main__":
    data = [64, 34, 25, 12, 22, 11, 90, 5]
    algos = [
        ("冒泡排序",  bubble_sort),
        ("选择排序",  selection_sort),
        ("插入排序",  insertion_sort),
        ("快速排序",  lambda a: quick_sort(a.copy())),
        ("归并排序",  lambda a: merge_sort(a.copy())),
        ("堆排序",    heap_sort),
    ]
    for name, fn in algos:
        a = data.copy()
        fn(a)
        print(f"{name:8s} → {a}")
  `,
  howto: `
    <p><b>交互方式：</b></p>
    <ul>
      <li>选择<b>排序算法</b>与<b>数据规模</b>（8–64）；</li>
      <li>按 <b>空格</b> 连续播放，按 <b>→</b> 单步执行，<b>R</b> 重置；</li>
      <li>下方代码面板<b>同步高亮</b>当前执行行；</li>
      <li>"乱序 / 升序 / 降序 / 近有序"按钮生成不同特征的数据。</li>
    </ul>
    <div class="task">
    <p><b>🎯 实验任务（做完应能回答）：</b></p>
    <ol>
      <li>用同一组「近有序」数据分别跑冒泡与快速排序，比较比较次数；</li>
      <li>找出在「乱序」数据上写入次数最少的算法；</li>
      <li>对 n=8 和 n=64 各跑一次冒泡，看比较次数是否约成 4 倍（n² 关系）。</li>
    </ol>
    <p class="concl"><b>应得结论：</b>复杂度只是<b>上界</b>：冒泡在近有序数据上接近 O(n)，快排在特定输入下会退化；实际代价还要看比较与写入哪个更贵。</p>
    </div>
  `,
  create(env) {
    const c = env.makeCanvas();
    const ctx = c.ctx;
    env.onDestroy(() => c.destroy());

    const PAD = 34;
    let alg = "bubble";
    let n = 30;
    let A = [];
    let S = null;
    let gen = null;
    let finished = false;
    let acc = 0;

    function newS() {
      S = {
        A,
        cmp: [-1, -1], swp: [-1, -1],
        pivot: -1, range: [-1, -1],
        sortedRanges: [],
        lineNo: 0, msg: "就绪",
        ops: { cmp: 0, swp: 0 },
        done: false,
        setCmp(i, j) { this.ops.cmp++; this.cmp = [i, j]; this.swp = [-1, -1]; },
        setSwap(i, j) { this.ops.swp++; this.swp = [i, j]; this.cmp = [-1, -1]; [this.A[i], this.A[j]] = [this.A[j], this.A[i]]; },
        markRange(lo, hi) { if (lo < hi) this.sortedRanges.push([lo, hi]); },
        setRange(lo, hi) { this.range = [lo, hi]; },
        setPivot(i) { this.pivot = i; },
        setMsg(m) { this.msg = m; },
        setLine(n) { this.lineNo = n; },
      };
    }

    function genData(mode = "random") {
      const arr = Array.from({ length: n }, (_, i) => (i + 1) / n);
      if (mode === "random") {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = randi(0, i);
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
      } else if (mode === "desc") {
        arr.reverse();
      } else if (mode === "nearly") {
        for (let i = 0; i < 3; i++) {
          const j = randi(0, arr.length - 1), k = randi(0, arr.length - 1);
          [arr[j], arr[k]] = [arr[k], arr[j]];
        }
      }
      return arr;
    }

    function start(algKey, data) {
      A = data;
      newS();
      const g = GENS[algKey].gen;
      const n = A.length;
      gen = algKey === "quick" ? g(A, S, 0, n - 1)
          : algKey === "merge" ? g(A, S, 0, n)
          : g(A, S);
      finished = false;
      acc = 0;
      S.setLine(0);
      env.theory.setCode(GENS[algKey].code, 0);
      stepOnce(); // 执行到第一个 yield，显示初始状态
    }

    function stepOnce() {
      if (finished || !gen) return;
      const r = gen.next();
      if (r.done) { finished = true; S.done = true; S.setMsg("排序完成 ✓"); }
      env.theory.setCode(GENS[alg].code, S.lineNo);
    }

    function finishAll() {
      if (!gen || finished) return;
      while (!finished) stepOnce();
      env.theory.setCode(GENS[alg].code, -1);
    }

    const api = {
      update(dt) {
        acc += dt;
        while (acc >= 0.07 && !finished) {
          acc -= 0.07;
          stepOnce();
        }
      },
      step() { stepOnce(); },
      render() { draw(); },
      reset() { start(alg, genData("random")); },
    };
    env.controls.bind(api);

    env.params.select({
      label: "排序算法", value: "bubble",
      options: Object.entries(GENS).map(([k, v]) => ({ label: v.name, value: k })),
      onchange: v => { alg = v; start(v, genData("random")); },
    });
    env.params.slider({ key: "n", label: "数据规模 n", min: 8, max: 64, step: 2, value: n, onchange: v => { n = v; start(alg, genData("random")); } });
    env.params.button([
      { label: "乱序", onclick: () => start(alg, genData("random")) },
      { label: "近有序", onclick: () => start(alg, genData("nearly")) },
      { label: "降序", onclick: () => start(alg, genData("desc")) },
    ]);
    env.params.button({ label: "瞬间完成", onclick: () => finishAll(), accent: true });

    /* ---- 渲染 ---- */
    function inSorted(i) {
      return S.sortedRanges.some(([lo, hi]) => i >= lo && i < hi);
    }

    function draw() {
      const W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);

      const bw = (W - 2 * PAD) / n;
      const baseY = H - PAD;
      const maxH = H - PAD * 2 - 10;

      // 区间背景
      if (S.range[0] >= 0) {
        const [lo, hi] = S.range;
        ctx.fillStyle = "rgba(255,180,84,.05)";
        ctx.fillRect(PAD + lo * bw, PAD, (hi - lo + 1) * bw, maxH + 10);
      }

      for (let i = 0; i < n; i++) {
        const v = A[i];
        const bh = Math.max(2, v * maxH);
        const x = PAD + i * bw + bw * 0.12;
        const y = baseY - bh;
        let col;
        if (inSorted(i)) col = PAL.green;
        else if (i === S.pivot && S.pivot >= 0) col = PAL.violet;
        else if (S.swp[0] === i || S.swp[1] === i) col = PAL.red;
        else if (S.cmp[0] === i || S.cmp[1] === i) col = PAL.amber;
        else col = "rgba(139,152,171,.55)";

        ctx.save();
        if (S.swp[0] === i || S.swp[1] === i || S.cmp[0] === i || S.cmp[1] === i) {
          ctx.shadowColor = col; ctx.shadowBlur = 8;
        }
        ctx.fillStyle = col;
        const bw2 = Math.max(1.5, bw * 0.76);
        ctx.beginPath();
        ctx.roundRect(x, y, bw2, bh, Math.min(3, bw2 / 2));
        ctx.fill();
        ctx.restore();
        if (n <= 24 && bh > 12) {
          text(ctx, `${Math.round(v * 100)}`, x + bw2 / 2, y - 4, { size: 9, mono: true, color: PAL.dim, align: "center" });
        }
      }

      // 状态条
      panelBg(ctx, 10, 10, Math.min(320, W - 20), 44);
      text(ctx, GENS[alg].name, 20, 27, { size: 11, mono: true, color: PAL.amber, weight: 600 });
      text(ctx, `比较 ${S.ops.cmp} · 交换 ${S.ops.swp} · ${S.msg}`, 20, 43, { size: 9.5, mono: true, color: PAL.dim });
    }

    function drawReadout() {
      env.readout(`
        <div class="row"><span>算法</span><b class="amber">${GENS[alg].name}</b></div>
        <div class="row"><span>比较次数</span><b>${fmt(S.ops.cmp, 0)}</b></div>
        <div class="row"><span>交换 / 写入次数</span><b class="cyan">${fmt(S.ops.swp, 0)}</b></div>
        <div class="row"><span>数据规模</span><b>${n}</b></div>
        <div class="row"><span>理论复杂度</span><b class="green">${alg === "quick" || alg === "merge" || alg === "heap" ? "O(n·log n)" : "O(n²)"}</b></div>
        <div class="row"><span>当前操作</span><b style="font-size:10px">${S.msg}</b></div>
        <div class="row"><span>状态</span><b class="${S.done ? "green" : "amber"}">${S.done ? "已完成" : finished ? "完成" : "执行中"}</b></div>
      `);
    }
    start(alg, genData("random"));
    drawReadout();
    const rt = setInterval(drawReadout, 250);
    env.onDestroy(() => clearInterval(rt));
  },
};
