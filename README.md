# 股票板块走势分析工具

可视化查看港股和美股不同板块的涨跌走势，自动分析最值得投资的板块和股票。

## 功能特性

- **分市场展示**：港股和美股分别展示
- **多时间维度**：支持 1年、3月、1周 走势查看
- **可视化图表**：
  - 柱状图：各板块涨跌幅对比
  - 热力图：用颜色深浅表示涨跌幅度
- **智能分析**：自动计算并展示最值得投资的板块和股票 TOP 5
- **数据持久化**：本地 JSON 文件存储，支持手动刷新

## 技术栈

- 后端：Python + FastAPI
- 前端：原生 JavaScript + Chart.js
- 数据源：Yahoo Finance API

## 快速开始

### 1. 安装依赖

```bash
cd backend
pip install -r requirements.txt
```

### 2. 启动服务

```bash
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

或直接双击 `启动服务.bat`（Windows）

### 3. 访问页面

- 港股：http://localhost:8000/hk.html
- 美股：http://localhost:8000/us.html

## 项目结构

```
股票走势/
├── backend/
│   ├── main.py              # FastAPI 主程序
│   ├── requirements.txt     # Python 依赖
│   ├── data/               # JSON 数据存储
│   └── services/
│       ├── yahoo_finance.py # Yahoo Finance API 封装
│       ├── data_storage.py  # 本地数据存储
│       ├── data_fetcher.py  # 数据获取服务
│       └── analyzer.py      # 数据分析服务
├── frontend/
│   ├── hk.html            # 港股页面
│   ├── us.html            # 美股页面
│   ├── css/style.css
│   └── js/
│       ├── api.js
│       ├── chart.js
│       └── app.js
├── 启动服务.bat           # Windows 启动脚本
└── 启动服务.sh           # Linux/Mac 启动脚本
```

## API 接口

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/sectors/{market}` | GET | 获取板块数据 |
| `/api/stocks/{market}` | GET | 获取股票数据 |
| `/api/analysis/{market}` | GET | 获取分析结果 |
| `/api/heatmap/{market}` | GET | 获取热力图数据 |
| `/api/refresh/{market}` | POST | 手动刷新数据 |

## 注意事项

- Yahoo Finance API 在部分网络环境可能无法访问，系统会自动使用模拟数据
- 数据默认缓存 24 小时，可手动刷新获取最新数据
- 数据存储在 `backend/data/` 目录下
