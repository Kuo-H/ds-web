# 智课实验室 · 互动可视化课件

> 纯前端零依赖的机器学习 / 深度学习 / 算法可视化教学平台，让抽象概念"可见可触"。

[![GitHub Pages](https://img.shields.io/badge/pages-live-success.svg)](https://ledan2001-2025.github.io/ds-web/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/python-3.x+-green.svg)](https://www.python.org/)

---

## 🌐 在线访问

**http://ledan2001-2025.github.io/ds-web/**

无框架、无构建工具，浏览器直接打开即可使用。

---

## ✨ 功能亮点

- **16 个互动实验**：覆盖机器学习（6）、深度学习（5）、算法可视化（5）三大模块
- **纯 Canvas 动画**：60fps 流畅渲染，支持缩放与高分屏（DPR 自适应）
- **可运行 Python 代码**：每个实验附带标准库实现的完整代码（无 numpy 依赖）
- **知识点解析面板**：支持拖拽调整高度，三 Tab 切换（知识 / 代码 / 指南）
- **键盘快捷键**：`空格` 播放暂停 · `→` 单步执行 · `R` 重置
- **零依赖部署**：ES Module 原生加载，无需打包，`file://` 或任意静态服务器均可

---

## 📦 实验清单

### 机器学习（ML）

| # | 实验 | 核心概念 |
|---|------|----------|
| 01 | 线性回归与梯度下降 | MSE、梯度下降、学习率 |
| 02 | K-Means 聚类 | 迭代指派-更新、局部最优 |
| 03 | 感知机与逻辑回归 | 硬阈值 vs 概率输出、交叉熵 |
| 04 | K 近邻分类（KNN） | 距离度量、投票决策 |
| 05 | 决策树与 Gini 划分 | 信息增益、递归分裂 |
| 06 | 支持向量机（SVM） | 最大间隔、核技巧 |

### 深度学习（DL）

| # | 实验 | 核心概念 |
|---|------|----------|
| 07 | 神经网络前向传播 | 矩阵乘法、激活传播 |
| 08 | 激活函数对比 | Sigmoid / ReLU / GELU 等 6 种 |
| 09 | 反向传播（XOR） | 链式法则、梯度累积 |
| 10 | 卷积神经网络（CNN） | 卷积核滑动、特征图生成 |
| 11 | 注意力机制 | Softmax 归一化、权重求和 |

### 算法可视化（Algo）

| # | 实验 | 核心概念 |
|---|------|----------|
| 12 | 排序算法可视化 | 冒泡/选择/插入/快排/归并/堆 |
| 13 | 路径规划 BFS/DFS/A* | 队列/栈、启发式搜索 |
| 14 | 栈与队列 | LIFO / FIFO、双栈实现队列 |
| 15 | 二叉搜索树（BST） | 插入/删除/中序遍历 |
| 16 | 汉诺塔（递归） | 分治、2^n 最优步数 |

---

## 🛠 快速开始

### 本地运行

```bash
# 方式一：Python 内置服务器（推荐）
python -m http.server 8931

# 方式二：Node.js
npx serve . -p 8931

# 然后访问 http://127.0.0.1:8931
```

### 项目结构

```
ds_web/
├── index.html              # SPA 入口（可视化课件）
├── css/style.css           # 全局样式（暗色主题）
├── js/
│   ├── main.js             # 入口
│   ├── app.js              # 核心：路由/Env API/渲染
│   ├── engine.js           # Canvas 工具函数
│   ├── registry.js         # 实验注册表
│   └── demos/              # 16 个独立实验模块
├── start-python.bat        # 一键本地服务器（Python）
├── .gitignore              # 排除 .workbuddy 等敏感目录
├── 项目文档v1.md            # 完整技术文档
└── GitHub部署教程.md        # 部署到 GitHub Pages 教程
```

---

## ⌨️ 快捷键

| 按键 | 功能 |
|------|------|
| `空格` | 播放 / 暂停动画 |
| `→` | 单步执行 |
| `R` | 重置当前实验 |

---

## 🔧 Env API（扩展开发）

每个实验通过 `create(env)` 接收统一环境对象：

```javascript
export default {
  id: "my-demo",
  title: "我的实验",
  create(env) {
    const c = env.makeCanvas();
    env.params.slider({ key: "lr", label: "学习率", min: 0.01, max: 1, value: 0.1 });
    env.controls.bind({ update(dt), step(), reset(), render(t) });
  }
};
```

新增实验只需在 `js/demos/` 添加文件并注册到 `registry.js`。

---

## 📄 相关文档

- [项目文档 v1](./项目文档v1.md) — 需求规格 / 技术架构 / 用户使用手册
- [GitHub 部署教程](./GitHub部署教程.md) — 从零部署到 GitHub Pages 完整流程

---

## 📝 技术栈

| 层 | 技术 |
|----|------|
| 前端 | Vanilla ES Module（零框架） |
| 渲染 | HTML5 Canvas + ResizeObserver + DPR 适配 |
| 动画 | Generator（yield）步进控制 + requestAnimationFrame |
| 路由 | Hash 路由（`#/demo/:id`） |
| 样式 | CSS Custom Properties（暗色仪表盘主题） |
| 高亮 | 正则表达式 Python 语法着色 |

---

## 📜 License

MIT License

---

> 本项目仅供教学演示，代码为简化实现，实际工程请使用专业框架与库。
