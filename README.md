# AI 周报生成器

> 桌面端 AI 周报助手 — 自动抓取 Git 提交记录，AI 一键生成专业周报。

<p align="center">
  <img src="resources/icon.png" width="128" alt="icon" />
</p>

## ✨ 功能亮点

- **Git 智能扫描** — 无需安装 Git CLI，纯 JS 引擎读取本地仓库
- **多仓库 + 多分支 + 多作者** — 按仓库、分支、作者灵活筛选提交
- **AI 驱动生成** — 对接 OpenAI / Anthropic 等主流 API，一键生成结构化报告
- **时间范围快捷选择** — 本周、上周、本月、上月，也可自定义
- **玻璃拟态 UI** — 年轻活泼的视觉风格，支持浅色/深色/跟随系统
- **中英双语** — 登录或设置中随时切换
- **报告管理** — 历史记录持久化，支持展开查看、一键复制、删除管理

## 🖥 技术栈

| 层 | 技术 |
|---|---|
| 桌面框架 | Electron 28 |
| 构建工具 | electron-vite + Vite 5 |
| 前端框架 | React 18 + TypeScript |
| 路由 | react-router-dom v6 |
| 状态管理 | Zustand |
| UI 样式 | Tailwind CSS 3 |
| 图标 | lucide-react |
| Git 引擎 | isomorphic-git（纯 JS，无需系统 Git） |
| AI 接入 | axios（OpenAI / Anthropic API） |
| 持久化 | electron-store |
| 打包 | electron-builder（NSIS 安装包） |

## 📦 快速开始

### 环境要求

- **Node.js** ≥ 18
- **npm** ≥ 9

### 安装 & 运行

```bash
# 克隆仓库
git clone https://github.com/NoCandles/week-month-app.git
cd week-month-app

# 安装依赖
npm install

# 开发模式启动
npm run dev
```

### 打包为安装程序

```bash
# Windows 平台
npm run package
```

打包产物位于 `release/` 目录。

## 📖 使用指南

### 1. 进入应用

打开应用直接进入主页，无需登录。

### 2. 配置 AI 服务

进入 **设置 → AI 设置**，填写以下信息：

| 配置项 | 说明 |
|---|---|
| API 提供商 | OpenAI / Anthropic（或其他兼容接口） |
| API 地址 | 接口 Base URL |
| API Key | 你的密钥 |
| 模型 | 例如 `gpt-4o`、`claude-3-opus` 等 |
| 报告风格 | 简洁 / 详细 / 正式 |

### 3. 添加 Git 仓库

在 **设置 → 账号管理** 中添加本地 Git 仓库路径。

### 4. 生成周报

点击首页的 **「生成周报」**，进入四步流程：

1. **选择时间 & 仓库** — 快速选择本周/上周/本月/上月，点击「添加仓库」选择本地 Git 项目
2. **筛选提交** — 按分支和作者二次筛选，点击「抓取 Commit 记录」
3. **AI 生成** — 查看抓取结果，点击「AI 一键生成」
4. **查看结果** — 复制内容或保存到历史记录

### 托盘快捷操作

| 操作 | 效果 |
|---|---|
| 单击托盘图标 | 显示 / 恢复主窗口 |
| 右键托盘图标 | 显示菜单（生成周报 / 打开窗口 / 退出） |
| 点击窗口 ✕ | 最小化到托盘，不退出 |

## 🗂 项目结构

```
week-month-app/
├── src/
│   ├── main/                  # Electron 主进程
│   │   ├── index.ts           # 主入口：窗口、托盘、IPC
│   │   └── services/
│   │       └── docx.ts        # Word 文档生成服务
│   ├── preload/
│   │   └── index.ts           # 预加载桥接（contextBridge）
│   └── renderer/              # React 渲染进程
│       ├── index.html
│       └── src/
│           ├── main.tsx        # React 入口
│           ├── App.tsx         # 路由 & 初始化
│           ├── pages/
│           │   ├── Home.tsx           # 首页
│           │   ├── Settings.tsx       # 设置中心
│           │   └── GenerateReport.tsx  # 四步生成向导
│           ├── stores/         # Zustand 状态
│           │   ├── authStore.ts
│           │   ├── reportStore.ts
│           │   ├── settingsStore.ts
│           │   ├── themeStore.ts
│           │   └── langStore.ts
│           ├── services/       # 业务逻辑
│           │   ├── ai.ts
│           │   └── git.ts
│           ├── i18n/           # 国际化
│           │   ├── zh.ts
│           │   ├── en.ts
│           │   └── index.ts
│           ├── hooks/
│           │   └── useT.ts     # 翻译 Hook
│           ├── types/
│           ├── utils/
│           └── styles/
│               └── index.css   # 玻璃拟态主题
├── resources/
│   ├── icon.png
│   └── icon.ico
├── scripts/
│   └── generate_icon.py       # 图标生成脚本
├── package.json
├── electron.vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

## 🔧 开发指引

```bash
# 启动开发模式（支持 HMR）
npm run dev

# 构建生产版本
npm run build

# 预览构建结果
npm run preview

# 打包 Windows 安装程序
npm run package

# TypeScript 类型检查
npx tsc --noEmit
```

### 重新生成应用图标

```bash
pip install Pillow
cd scripts && python generate_icon.py
```

生成的图标文件将输出到 `resources/` 目录。

## ❓ 常见问题

**Q: 报错"不是有效的 Git 仓库"？**

确保选择的目录包含 `.git` 文件夹。使用 `git init` 或 `git clone` 创建的本地仓库均可识别。

**Q: AI 生成失败？**

检查 AI 设置中的 API 地址和 Key 是否正确。支持任何兼容 OpenAI API 格式的接口（包括本地模型如 Ollama、LM Studio 等）。

**Q: 如何选择所有人的提交？**

在选择分支和作者的界面，不勾选任何条目即表示不限制。

## 📄 License

MIT License

---

<p align="center">
  Made with ❤️ for developers who hate writing reports
</p>
