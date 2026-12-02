# 项目上传 GitHub 并开启 Pages 访问 —— 完整教程

> **适用场景**：将本地 Web 项目部署到 GitHub，并通过 GitHub Pages 生成在线访问地址。
> **更新日期**：2026-08-15
> **版本**：v1.0.0

---

## 一、前置条件

### 1.1 需要准备的环境

| 项目 | 要求 | 说明 |
|------|------|------|
| **Git** | 已安装 | 终端输入 `git --version` 验证 |
| **GitHub 账号** | 已注册 | https://github.com/signup |
| **项目代码** | 已就绪 | 存放于本地目录，如 `C:\Users\...\ds_web` |
| **网络环境** | 可访问 GitHub | 国内可能需要代理或镜像工具 |

### 1.2 验证 Git 是否可用

```bash
git --version
git config --global user.name    # 查看当前用户名
git config --global user.email  # 查看当前邮箱
```

---

## 二、创建 GitHub 仓库

### 2.1 通过 API 创建（自动化方式）

使用 **Personal Access Token (PAT)** 调用 GitHub API 创建仓库，无需在网页手动操作。

**第一步：生成 Personal Access Token**

1. 登录 https://github.com
2. 点击右上角头像 → **Settings**
3. 左侧菜单底部找到 **Developer settings**
4. 点击 **Personal access tokens** → **Tokens (classic)**
5. 点击 **Generate new token** → **Generate new token (classic)**
6. 填写以下信息：
   - **Note**：随便填，如 `deploy-ds-web`
   - **Expiration**：建议选择 `No expiration`（永不过期）或 `7 days`
   - **Scopes**：勾选 `repo`（全选）
7. 点击底部 **Generate token**
8. **立即复制生成的 Token**（格式：`ghp_xxxxxxxxxxxx`），后续无法再查看

> ⚠️ **安全提示**：Token 相当于密码，切勿提交到代码仓库或公开分享。

**第二步：调用 API 创建仓库**

```powershell
$headers = @{
    "Authorization" = "token YOUR_TOKEN_HERE"
    "Accept"        = "application/vnd.github.v3+json"
    "X-GitHub-Api-Version" = "2022-11-28"
}

$body = '{
    "name": "ds-web",
    "description": "智课实验室 · 机器学习/深度学习/算法互动可视化课件",
    "private": false,
    "auto_init": false
}'

Invoke-RestMethod -Uri "https://api.github.com/user/repos" -Method Post `
    -Headers $headers -Body $body -ContentType "application/json; charset=utf-8"
```

执行后返回仓库信息，记录 `html_url` 和 `clone_url`。

### 2.2 备选方案：手动创建

如果不使用 API，也可在网页手动创建：

1. 登录 GitHub，点击右上角 **+** → **New repository**
2. 填写：
   - **Repository name**：`ds-web`（或自定义）
   - **Description**：项目描述（可选）
   - **Visibility**：选择 **Public**（公开）或 **Private**（私有）
   - 取消勾选 "Add a README file"
3. 点击 **Create repository**

---

## 三、本地 Git 配置与初始化

### 3.1 配置用户信息

```bash
# 进入项目目录（请替换为你的本地项目路径）
cd /path/to/ds_web

# 设置全局用户名和邮箱（影响所有仓库）
git config --global user.name "你的GitHub用户名"
git config --global user.email "你的邮箱@xxx.com"

# 设置当前仓库的用户信息（优先级更高）
git config user.name "你的GitHub用户名"
git config user.email "你的邮箱@xxx.com"
```

> **隐私建议**：GitHub 提供 `noreply@github.com` 作为隐私邮箱，可在 [GitHub Email Settings](https://github.com/settings/emails) 中启用。

### 3.2 初始化 Git 仓库

```bash
# 在项目根目录初始化
git init

# 添加所有文件到暂存区
git add .

# 查看暂存状态
git status
```

### 3.3 创建首次提交

```bash
git commit -m "feat: 智课实验室互动可视化课件 v1.0

- 16个实验：机器学习(6) / 深度学习(5) / 算法可视化(5)
- 纯前端零依赖，ES Module + Canvas 动画
- 知识点解析面板支持拖拽调整高度
- 每个实验附可运行的纯Python代码（无numpy依赖）"
```

---

## 四、推送代码到 GitHub

### 4.1 添加远程仓库

```bash
# 添加远程仓库地址（使用用户名:Token格式）
git remote add origin https://USERNAME:TOKEN@github.com/USERNAME/REPO_NAME.git

# 例如（请将 USERNAME 与 TOKEN 替换为自己的，切勿把真实 Token 提交到仓库）：
git remote add origin https://USERNAME:TOKEN@github.com/USERNAME/REPO_NAME.git
```

> **注意**：Token 中的特殊字符需要正确编码，或使用 `x-access-token` 前缀：
> ```bash
> git remote add origin https://x-access-token:TOKEN@github.com/USERNAME/REPO_NAME.git
> ```

### 4.2 重命名默认分支

```bash
# 将主分支重命名为 main（GitHub 默认）
git branch -M main
```

### 4.3 推送代码

```bash
# 推送到远程并设置上游追踪
git push -u origin main
```

### 4.4 ⚠️ 常见问题：gitclone.com 代理干扰

**现象**：推送时报错 `repository not found` 或指向 `gitclone.com`

**原因**：部分国产 Git 工具（如 GitClone）会修改全局 Git 配置，将所有 `https://` 请求重定向到代理服务器。

**排查命令**：
```bash
git config --global --list | Select-String "gitclone|insteadof"
```

**解决步骤**：
```bash
# 移除代理重定向配置
git config --global --unset url."https://gitclone.com/".insteadOf "https://"

# 重新添加远程仓库（使用正确的 GitHub 地址）
git remote set-url origin https://USERNAME:TOKEN@github.com/USERNAME/REPO_NAME.git

# 再次推送
git push -u origin main

# 推送完成后恢复原配置（如有需要）
git config --global url."https://gitclone.com/".insteadOf "https://"
```

---

## 五、开启 GitHub Pages

### 5.1 通过 API 开启

```powershell
$headers = @{
    "Authorization" = "token YOUR_TOKEN_HERE"
    "Accept"        = "application/vnd.github.v3+json"
    "X-GitHub-Api-Version" = "2022-11-28"
}

$body = '{
    "source": {
        "branch": "main",
        "path": "/"
    }
}'

Invoke-RestMethod -Uri "https://api.github.com/repos/USERNAME/REPO_NAME/pages" -Method Post `
    -Headers $headers -Body $body -ContentType "application/json"
```

### 5.2 手动开启（网页操作）

1. 进入仓库页面：https://github.com/USERNAME/REPO_NAME
2. 点击 **Settings** 标签
3. 左侧菜单找到 **Pages**
4. **Source** 选择 `Deploy from a branch`
5. **Branch** 选择 `main`，目录选 `/ (root)`
6. 点击 **Save**
7. 等待 1-2 分钟，页面会显示构建状态和访问地址

### 5.3 检查构建状态

```powershell
$headers = @{
    "Authorization" = "token YOUR_TOKEN_HERE"
    "Accept"        = "application/vnd.github.v3+json"
}

Invoke-RestMethod -Uri "https://api.github.com/repos/USERNAME/REPO_NAME/pages" -Headers $headers
```

返回关键字段：
- `status`：`building` | `built` | `errored`
- `html_url`：最终访问地址
- `build_status`：当前构建状态列表

---

## 六、验证网站访问

```bash
# 等待几秒后测试访问
Start-Sleep -Seconds 10
Invoke-WebRequest -Uri "https://USERNAME.github.io/REPO_NAME/" -UseBasicParsing
```

**成功标志**：
- HTTP 状态码：`200`
- 页面内容包含项目 HTML

---

## 七、安全审查

### 7.1 检查敏感信息泄露

在项目目录执行以下检查：

```bash
# 检查是否包含敏感关键词
git grep -E "password|token|secret|api.key|client.id|private.key|access.token"

# 检查是否提交敏感文件
git ls-files | Select-String "\.(env|key|pem|crt|p12)$"

# 检查 Git 历史中是否有 token
git log --all -p -S "ghp_" --all
git log --all -p -S "api_key" --all
```

### 7.2 清理已泄露的 Token（如有）

如果 Token 已不小心提交到仓库，**仅删除本地记录无效**，必须使用 `git-filter-repo` 重写历史：

```bash
# 安装 git-filter-repo
pip install git-filter-repo

# 重写历史，移除特定文件
git filter-repo --invert-paths --path your-secret-file.env

# 强制推送到远程（会覆盖远程历史）
git push --force origin main
```

> ⚠️ **强制推送会破坏他人 Fork**，请在确保无协作者的情况下使用。

### 7.3 撤销已泄露的 Token

如果 Token 已暴露在公开仓库中：

1. 立即到 GitHub 撤销：https://github.com/settings/tokens
2. 生成新 Token
3. 更新本地配置并重新推送

---

## 八、后续更新流程

项目代码更新后，重新推送即可自动更新网站：

```bash
cd /path/to/ds_web

# 查看变更
git status
git diff

# 添加变更
git add .

# 提交
git commit -m "fix: 修复 xxx 问题"

# 推送（GitHub Pages 会自动重建）
git push origin main
```

推送后约 **1-2 分钟** 网站自动更新。

---

## 九、完整操作速查表

```bash
# ① 初始化
git init
git add .
git commit -m "initial commit"

# ② 配置远程
git remote add origin https://USERNAME:TOKEN@github.com/USERNAME/REPO_NAME.git
git branch -M main

# ③ 推送
git push -u origin main

# ④ 开启 Pages（API）
# 执行上方 PowerShell 代码块

# ⑤ 验证
Invoke-WebRequest -Uri "https://USERNAME.github.io/REPO_NAME/" -UseBasicParsing
```

---

## 十、附录：常见问题

| 问题 | 原因 | 解决方案 |
|------|------|----------|
| `repository not found` | 仓库名或用户名错误 | 检查 remote URL |
| `Permission denied` | Token 无效或未授权 | 重新生成 PAT，确保勾选 `repo` |
| 推送指向 `gitclone.com` | Git 代理重定向配置 | 执行 `git config --global --unset url...` |
| Pages 显示 404 | 仓库为空或无 index.html | 确认推送成功且有入口文件 |
| 页面标题显示 `<title></title>` | 缺少 `index.html` | 确认项目根目录有 `index.html` |
| Token 泄露风险 | 硬编码在代码中 | 使用环境变量或 `.env` 文件 |

---

直接使用Agent帮你完成上传工作。

## 第一步：生成 GitHub 个人访问令牌（PAT）

1. 登录 [https://github.com](https://github.com/) （用你自己的 GitHub 账号）
2. 点击右上角头像 → **Settings**
3. 左侧菜单最下方点 **Developer settings**
4. 点 **Personal access tokens** → **Tokens (classic)**
5. 点 **Generate new token** → **Generate new token (classic)**
6. 填写：
   - **Note**：随便填，比如 `ds-web-deploy`
   - **Expiration**：选 `No expiration`（永不过期）或 `7 days`
   - 勾选权限：只勾 **repo**（全选）
7. 点底部 **Generate token**
8. **复制生成的令牌**（形如 `ghp_xxxxxxxxxxxx`），发给我

> ⚠️ 这个令牌只有我能看到，用完即止，不会泄露。

------

## 你还需要告诉我：

- **仓库名称**：我建议用 `ds-web`，你确认或改成其他名字
- 上面生成的 **GitHub Token**

------

拿到这两个信息后，我会自动完成：

1. 创建 GitHub 仓库 `ledan2001/ds-web`
2. 推送全部代码
3. 开启 GitHub Pages
4. 给你最终访问地址（类似 `https://ledan2001.github.io/ds-web/`）

*文档版本 v1.0 · 2026-08-15*
