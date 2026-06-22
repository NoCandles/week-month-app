# AI 周报生成器 & 桌宠小猫

> 桌面端 AI 周报助手 + 可爱桌宠小猫 🐱  
> 自动抓取 Git 提交记录，AI 一键生成专业周报/月报，累了还能撸猫！

<p align="center">
  <img src="resources/icon.png" width="128" alt="icon" />
</p>

---

## ✨ 功能亮点

### 📋 AI 周报生成

- **Git 智能扫描** — 纯 JS 引擎读取本地仓库，无需安装 Git CLI
- **多仓库 + 多分支 + 多作者** — 按仓库、分支、作者灵活筛选提交
- **AI 驱动生成** — 对接 OpenAI / Anthropic 等主流 API，一键生成结构化报告
- **时间范围快捷选择** — 本周、上周、本月、上月，也可自定义
- **报告管理** — 历史记录持久化，支持展开查看、一键复制、删除管理

### 🐱 桌宠模式

- **桌面宠物猫** — 基于 Lottie 动画的可爱小猫常驻桌面
- **拖拽移动** — 按住小猫任意拖拽到桌面任何位置
- **收放自如** — 点击小猫展开操作面板，收起后仅显示迷你动画
- **拖拽投喂** — 直接把项目文件夹拖到小猫上即可加载 Git 仓库
- **面板操作** — 展开后可在面板中直接选择仓库、时间、作者、分支、生成报告
- **玻璃拟态 UI** — 毛玻璃效果，与桌面融为一体

### 🎨 界面

- **玻璃拟态设计** — 年轻活泼的视觉风格，支持浅色/深色/跟随系统
- **中英双语** — 登录或设置中随时切换

---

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
| 动画 | lottie-react（Lottie 动画） |
| Git 引擎 | isomorphic-git（纯 JS，无需系统 Git） |
| AI 接入 | axios（OpenAI / Anthropic API） |
| 持久化 | electron-store |
| 打包 | electron-builder（NSIS 安装包） |

---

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

---

## 📖 使用指南

### 模式一：AI 周报生成

**打开应用 → 进入主页 → 点击「生成周报」**，进入四步流程：

1. **选择时间 & 仓库** — 快速选择本周/上周/本月/上月，点击「添加仓库」选择本地 Git 项目
2. **筛选提交** — 按分支和作者二次筛选，点击「抓取 Commit 记录」
3. **AI 生成** — 查看抓取结果，点击「AI 一键生成」
4. **查看结果** — 复制内容或保存到历史记录

> 首次使用需在 **设置 → AI 设置** 中配置 API Key。

### 模式二：桌宠小猫（推荐 🐱）

桌宠模式是一个常驻桌面的小猫窗口，融合了所有周报功能：

**启动桌宠：** 在设置中开启「桌宠模式」或直接访问 `/pet` 路由

**基本操作：**

| 操作 | 效果 |
|---|---|
| **点击小猫** | 收起态点击 → 展开操作面板 |
| **拖拽小猫** | 按住小猫任意区域 → 拖动窗口到任意位置 |
| **拖拽文件夹** | 直接把项目文件夹拖到小猫上 → 自动识别 Git 仓库 |
| **点击右上角 ▼** | 收起面板，恢复迷你小猫 |

**生成报告流程（全部在面板内完成）：**

1. **投喂仓库** — 拖拽文件夹或展开仓库列表勾选
2. **选时间** — 本周/上周/本月/上月或自定义日期
3. **选作者 & 分支** — 筛选提交人、选择分支
4. **获取记录** — 点击「获取记录」按钮
5. **生成报告** — 点击「生成报告」按钮
6. **复制结果** — 一键复制报告内容

> 面板中的齿轮按钮可快速配置 AI 接口，无需跳转设置页。

---

## 🗂 项目结构

```
week-month-app/
├── src/
│   ├── main/                  # Electron 主进程
│   │   ├── index.ts           # 主入口：窗口管理、IPC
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
│           │   ├── Home.tsx            # 首页（周报模式）
│           │   ├── Settings.tsx        # 设置中心
│           │   ├── Setup.tsx           # 初始设置
│           │   ├── GenerateReport.tsx  # 四步生成向导
│           │   └── Pet.tsx            # 🐱 桌宠页面
│           ├── stores/         # Zustand 状态
│           │   ├── authStore.ts
│           │   ├── reportStore.ts
│           │   ├── settingsStore.ts
│           │   ├── themeStore.ts
│           │   ├── langStore.ts
│           │   └── petStore.ts         # 🐱 桌宠状态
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
│   ├── icon.ico
│   └── cat-movement.json       # 🐱 Lottie 猫动画
├── scripts/
│   └── generate_icon.py       # 图标生成脚本
├── package.json
├── electron.vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

---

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

---

## ❓ 常见问题

**Q: 报错"不是有效的 Git 仓库"？**

确保选择的目录包含 `.git` 文件夹。使用 `git init` 或 `git clone` 创建的本地仓库均可识别。

**Q: AI 生成失败？**

检查 AI 设置中的 API 地址和 Key 是否正确。支持任何兼容 OpenAI API 格式的接口（包括本地模型如 Ollama、LM Studio 等）。

**Q: 如何选择所有人的提交？**

在选择分支和作者的界面，不勾选任何条目即表示不限制。

**Q: 桌宠窗口拖不动？**

按住小猫身体（非按钮、输入框等交互元素）即可拖拽。如果误触了按钮区域，换个位置再拖。

**Q: 如何退出桌宠模式？**

在设置中关闭「桌宠模式」开关，或直接关闭桌宠窗口。

---

## 📄 License

MIT License

---

<p align="center">
  Made with ❤️ for developers who hate writing reports
  <br />
  <sub>🐱 桌宠小猫陪你写周报，再也不孤单</sub>
</p>
