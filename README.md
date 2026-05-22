# InterviewPractice — Java 面试练习平台

自用的 Java 开发面试八股文练习网站。支持从浏览器保存的网页（MHTML）导入面试题，分主题练习，AI 评估打分，语音输入回答。

## 快速开始

```bash
# 1. 安装依赖（仅首次）
npm install

# 2. 配置 API Key
cp .env.local.example .env.local
# 编辑 .env.local，填入 API Key

# 3. 启动
npm run dev
# 打开 http://localhost:3000
```

或者用项目自带的启动脚本：

```bash
chmod +x start.sh
./start.sh          # 开发模式
```

## 环境配置（.env.local）

| 变量 | 说明 | 必填 |
|------|------|------|
| `ANTHROPIC_API_KEY` | AI 评估 API Key | 是 |
| `ANTHROPIC_BASE_URL` | AI API 地址，默认 Anthropic 官方 | 否 |
| `STT_API_KEY` | 语音转写 API Key（Whisper 格式） | 否* |
| `STT_BASE_URL` | 语音转写 API 地址，默认 OpenAI | 否* |

> \* 不配置语音转写也能用，系统会通过浏览器内置语音识别显示实时文字，但准确度较低。配置 Whisper API 可获更高精度。

## 功能

- **题库导入**：上传 `.mhtml` 文件（浏览器保存的网页），自动提取面试题和标准答案
- **分主题练习**：按 MySQL / Java / Spring 等主题浏览题目，跟踪练习状态
- **AI 评估**：提交答案后 AI 打分（0-10）并给出反馈和改进建议
- **语音输入**：点击麦克风录音，边说边看到实时文字，停止后 Whisper 高精度转写
- **语音朗读**：AI 反馈可通过 TTS 朗读
- **深色模式**：支持亮色/深色切换

## 如何添加新题库

1. 用浏览器打开面试题网站（如 [javabetter.cn](https://javabetter.cn) 的面试题页面）
2. 右键 → "另存为" → 选择 "网页，单个文件"（`.mhtml` 格式）
3. 在本站点击 "导入题库" → 上传刚才保存的文件
4. 系统自动识别主题、提取题目和答案

## 项目结构

```
src/
├── app/
│   ├── page.tsx                    # 首页 - 主题卡片列表
│   ├── layout.tsx                  # 全局布局（导航栏、主题）
│   ├── upload/page.tsx             # 题库上传页
│   ├── topics/[topicId]/           # 主题详情 - 题目列表
│   └── api/                        # API 路由
│       ├── upload/                 # MHTML 解析导入
│       ├── topics/                 # 主题/题目查询
│       ├── questions/[id]/evaluate # AI 评估
│       └── voice/transcribe        # 语音转写
├── components/
│   ├── ui/           # 基础 UI 组件（按钮、卡片等）
│   ├── layout/       # 导航栏、主题切换
│   ├── topics/       # 主题卡片
│   ├── questions/    # Markdown 渲染、答案展示
│   ├── voice/        # 语音录制、播放
│   └── upload/       # 文件拖拽上传
├── hooks/            # 自定义 Hook（语音识别、TTS）
├── lib/              # 核心逻辑（DB、MHTML 解析、AI 客户端）
└── types/            # TypeScript 类型
```

## 技术栈

- Next.js 14 + TypeScript
- Tailwind CSS + Radix UI
- SQLite（better-sqlite3）
- Anthropic SDK（AI 评估，兼容 DeepSeek 等端点）
- OpenAI Whisper API（语音转写）
- Web Speech API（浏览器 TTS + 实时语音反馈）
