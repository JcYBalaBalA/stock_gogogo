"""
数据分析服务
提供板块和股票的涨跌分析、投资建议
"""
from typing import Dict, List, Optional
from datetime import datetime


class DataAnalyzer:
    """数据分析服务"""

    def __init__(self):
        self.periods = ["1year", "3month", "1month", "1week"]

    def analyze_sectors(self, sectors_data: List[Dict], period: str) -> List[Dict]:
        """
        分析板块数据
        按指定时间段排序，返回涨幅最大的板块
        """
        if not sectors_data:
            return []

        results = []
        for sector in sectors_data:
            period_data = sector.get("periods", {}).get(period)
            if period_data:
                results.append({
                    "sector_name": sector.get("sector_name", ""),
                    "change_percent": period_data.get("change_percent", 0),
                    "stock_count": period_data.get("stock_count", 0),
                    "all_periods": sector.get("periods", {})
                })

        # 按涨跌幅排序
        results.sort(key=lambda x: x["change_percent"], reverse=True)
        return results

    def analyze_stocks(self, stocks_data: List[Dict], period: str) -> List[Dict]:
        """
        分析股票数据
        按指定时间段排序，返回涨幅最大的股票
        """
        if not stocks_data:
            return []

        results = []
        for stock in stocks_data:
            period_data = stock.get("periods", {}).get(period)
            if period_data:
                results.append({
                    "symbol": stock.get("symbol", ""),
                    "name": stock.get("name", ""),
                    "sector": stock.get("sector", ""),
                    "current_price": stock.get("current_price", 0),
                    "change_percent": period_data.get("change_percent", 0),
                    "all_periods": stock.get("periods", {})
                })

        # 按涨跌幅排序
        results.sort(key=lambda x: x["change_percent"], reverse=True)
        return results

    def get_top_investment(self, sectors_data: List[Dict], stocks_data: List[Dict], period: str, top_n: int = 5) -> Dict:
        """
        获取最值得投资的板块和股票
        """
        top_sectors = self.analyze_sectors(sectors_data, period)[:top_n]
        top_stocks = self.analyze_stocks(stocks_data, period)[:top_n]

        return {
            "period": period,
            "top_sectors": top_sectors,
            "top_stocks": top_stocks,
            "generated_at": datetime.now().isoformat()
        }

    def generate_full_analysis(self, sectors_data: List[Dict], stocks_data: List[Dict]) -> Dict:
        """
        生成完整的分析报告（包含所有时间段）
        """
        analysis = {
            "market": sectors_data[0].get("market", "Unknown") if sectors_data else "Unknown",
            "generated_at": datetime.now().isoformat(),
            "periods": {}
        }

        for period in self.periods:
            analysis["periods"][period] = self.get_top_investment(
                sectors_data, stocks_data, period
            )

        return analysis

    def get_sector_trend(self, sector_data: Dict, period: str) -> Dict:
        """获取板块趋势数据（用于折线图）"""
        periods = sector_data.get("periods", {})
        period_data = periods.get(period, {})

        return {
            "sector_name": sector_data.get("sector_name", ""),
            "change_percent": period_data.get("change_percent", 0),
            "stock_count": period_data.get("stock_count", 0)
        }

    def prepare_heatmap_data(self, sectors_data: List[Dict], period: str) -> List[Dict]:
        """
        准备热力图数据
        返回每个板块的涨跌数据
        """
        results = []
        for sector in sectors_data:
            period_data = sector.get("periods", {}).get(period, {})
            results.append({
                "sector": sector.get("sector_name", ""),
                "change_percent": period_data.get("change_percent", 0)
            })

        return results
