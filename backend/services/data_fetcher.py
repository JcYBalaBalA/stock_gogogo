"""
数据获取服务
整合 Yahoo Finance 和本地存储，提供统一的数据访问接口
"""
from typing import Dict, List, Optional
from datetime import datetime
from .yahoo_finance import YahooFinanceService
from .data_storage import DataStorageService
from .analyzer import DataAnalyzer


class DataFetcherService:
    """数据获取服务"""

    def __init__(self):
        self.yf_service = YahooFinanceService()
        self.storage = DataStorageService()
        self.analyzer = DataAnalyzer()
        self.periods = ["1year", "3month", "1month", "1week"]

    def get_sectors(self, market: str, force_refresh: bool = False) -> Dict:
        """获取板块数据"""
        market = market.upper()

        # 尝试从缓存加载
        cached = self.storage.load_sectors(market, force_refresh)
        if cached and not force_refresh:
            return cached

        # 从 API 获取数据
        print(f"Fetching sectors data for {market} from Yahoo Finance...")
        sectors_data = self.yf_service.fetch_all_sectors_data(market)

        if sectors_data:
            # 保存到缓存
            self.storage.save_sectors(market, sectors_data)

            return {
                "market": market,
                "updated_at": datetime.now().isoformat(),
                "data": sectors_data
            }

        return {"market": market, "updated_at": None, "data": []}

    def get_stocks(self, market: str, force_refresh: bool = False) -> Dict:
        """获取股票数据"""
        market = market.upper()

        # 尝试从缓存加载
        cached = self.storage.load_stocks(market, force_refresh)
        if cached and not force_refresh:
            return cached

        # 从 API 获取数据
        print(f"Fetching stocks data for {market} from Yahoo Finance...")
        stocks_data = self.yf_service.fetch_all_stocks_data(market)

        if stocks_data:
            # 保存到缓存
            self.storage.save_stocks(market, stocks_data)

            return {
                "market": market,
                "updated_at": datetime.now().isoformat(),
                "data": stocks_data
            }

        return {"market": market, "updated_at": None, "data": []}

    def get_analysis(self, market: str, period: str = None, force_refresh: bool = False) -> Dict:
        """获取分析结果"""
        market = market.upper()

        # 如果指定了时间段，直接计算
        if period:
            sectors = self.get_sectors(market, force_refresh)
            stocks = self.get_stocks(market, force_refresh)

            return self.analyzer.get_top_investment(
                sectors.get("data", []),
                stocks.get("data", []),
                period
            )

        # 返回所有时间段的分析
        sectors = self.get_sectors(market, force_refresh)
        stocks = self.get_stocks(market, force_refresh)

        return self.analyzer.generate_full_analysis(
            sectors.get("data", []),
            stocks.get("data", [])
        )

    def get_line_chart_data(self, market: str, period: str) -> Dict:
        """获取折线图数据"""
        market = market.upper()
        sectors = self.get_sectors(market)

        # 准备每个板块的数据
        chart_data = {
            "labels": [s.get("sector_name", "") for s in sectors.get("data", [])],
            "datasets": []
        }

        for sector in sectors.get("data", []):
            period_data = sector.get("periods", {}).get(period, {})
            chart_data["datasets"].append({
                "label": sector.get("sector_name", ""),
                "data": [period_data.get("change_percent", 0)]
            })

        return chart_data

    def get_heatmap_data(self, market: str, period: str) -> List[Dict]:
        """获取热力图数据"""
        market = market.upper()
        sectors = self.get_sectors(market)

        return self.analyzer.prepare_heatmap_data(
            sectors.get("data", []),
            period
        )

    def refresh_data(self, market: str) -> Dict:
        """手动刷新数据"""
        market = market.upper()

        sectors = self.get_sectors(market, force_refresh=True)
        stocks = self.get_stocks(market, force_refresh=True)

        return {
            "market": market,
            "sectors_updated": sectors.get("updated_at"),
            "stocks_updated": stocks.get("updated_at"),
            "status": "success"
        }

    def get_cache_info(self, market: str) -> Dict:
        """获取缓存信息"""
        return self.storage.get_cache_info(market.upper())

    def get_stocks_history(self, market: str, period: str = "1y", force_refresh: bool = False) -> Dict:
        """获取股票历史K线数据"""
        market = market.upper()

        # 尝试从缓存加载
        cached = self.storage.load_history(market, force_refresh)
        if cached and not force_refresh:
            return cached

        # 从 API 获取数据
        print(f"Fetching stocks history for {market}...")
        history_data = self.yf_service.fetch_all_stocks_history(market, period)

        if history_data:
            self.storage.save_history(market, history_data)
            return {
                "market": market,
                "period": period,
                "updated_at": datetime.now().isoformat(),
                "data": history_data
            }

        return {"market": market, "period": period, "updated_at": None, "data": {}}
