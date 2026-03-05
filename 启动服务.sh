#!/bin/bash

# 股票板块走势分析工具 - 启动脚本

cd "$(dirname "$0")/backend"

echo "========================================"
echo "  股票板块走势分析工具"
echo "========================================"
echo ""

echo "[1/3] 检查并安装依赖..."
pip install -r requirements.txt -q

echo ""
echo "[2/3] 启动 FastAPI 服务..."
echo ""
echo "  港股页面: http://localhost:8000/hk.html"
echo "  美股页面: http://localhost:8000/us.html"
echo ""

python -m uvicorn main:app --host 0.0.0.0 --port 8000
