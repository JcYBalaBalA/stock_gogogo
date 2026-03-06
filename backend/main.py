"""
股票板块走势分析工具 - FastAPI 后端主程序
"""
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from typing import Optional
import uvicorn

from services.data_fetcher import DataFetcherService

# 创建应用
app = FastAPI(
    title="股票板块走势分析工具",
    description="港股和美股板块走势分析与可视化",
    version="1.0.0"
)

# 添加 CORS 中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 获取项目根目录
BASE_DIR = Path(__file__).parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"

# 挂载静态文件目录
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")

# 创建数据服务实例
data_fetcher = DataFetcherService()


# ============ 页面路由 ============

@app.get("/", response_class=HTMLResponse)
async def index():
    """主页 - 自动重定向到港股页面"""
    return """
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta http-equiv="refresh" content="0;url=/hk.html">
        <title>股票走势分析</title>
    </head>
    <body>
        <p>正在跳转到 <a href="/hk.html">港股分析</a></p>
    </body>
    </html>
    """


@app.get("/hk.html", response_class=HTMLResponse)
async def hk_page():
    """港股分析页面"""
    index_file = FRONTEND_DIR / "hk.html"
    if index_file.exists():
        return FileResponse(str(index_file))
    return HTMLResponse(content="<h1>港股页面不存在</h1>", status_code=404)


@app.get("/us.html", response_class=HTMLResponse)
async def us_page():
    """美股分析页面"""
    index_file = FRONTEND_DIR / "us.html"
    if index_file.exists():
        return FileResponse(str(index_file))
    return HTMLResponse(content="<h1>美股页面不存在</h1>", status_code=404)


# ============ API 路由 ============

@app.get("/api/sectors/{market}")
async def get_sectors(market: str, refresh: bool = Query(False)):
    """获取板块数据"""
    return data_fetcher.get_sectors(market, force_refresh=refresh)


@app.get("/api/stocks/{market}")
async def get_stocks(market: str, refresh: bool = Query(False)):
    """获取股票数据"""
    return data_fetcher.get_stocks(market, force_refresh=refresh)


@app.get("/api/analysis/{market}")
async def get_analysis(market: str, period: Optional[str] = None, refresh: bool = Query(False)):
    """获取分析结果"""
    return data_fetcher.get_analysis(market, period=period, force_refresh=refresh)


@app.get("/api/line-chart/{market}")
async def get_line_chart(market: str, period: str = "1year"):
    """获取折线图数据"""
    return data_fetcher.get_line_chart_data(market, period)


@app.get("/api/heatmap/{market}")
async def get_heatmap(market: str, period: str = "1year"):
    """获取热力图数据"""
    return data_fetcher.get_heatmap_data(market, period)


@app.post("/api/refresh/{market}")
async def refresh_data(market: str):
    """手动刷新数据"""
    return data_fetcher.refresh_data(market)


@app.get("/api/cache/{market}")
async def get_cache_info(market: str):
    """获取缓存信息"""
    return data_fetcher.get_cache_info(market)


@app.get("/api/history/{market}")
async def get_stocks_history(market: str, period: str = "1y", refresh: bool = Query(False)):
    """获取股票历史K线数据"""
    return data_fetcher.get_stocks_history(market, period, force_refresh=refresh)


# ============ 主程序入口 ============

if __name__ == "__main__":
    print("=" * 50)
    print("股票板块走势分析工具")
    print("=" * 50)
    print("服务地址: http://localhost:8000")
    print("港股页面: http://localhost:8000/hk.html")
    print("美股页面: http://localhost:8000/us.html")
    print("=" * 50)

    uvicorn.run(app, host="0.0.0.0", port=8000)
