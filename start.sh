#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

# Check if .env.local exists
if [ ! -f .env.local ]; then
  echo ">> 未检测到 .env.local，正在从模板创建..."
  cp .env.local.example .env.local
  echo ">> 请编辑 .env.local 填入 API Key 后重新运行"
  exit 1
fi

# Check if ANTHROPIC_API_KEY is configured
if grep -q "your_api_key_here" .env.local 2>/dev/null; then
  echo ">> 请在 .env.local 中填入 ANTHROPIC_API_KEY"
  exit 1
fi

# Install dependencies if needed
if [ ! -d node_modules ]; then
  echo ">> 安装依赖..."
  npm install
fi

echo ">> 启动开发服务器..."
npx next dev "$@"
