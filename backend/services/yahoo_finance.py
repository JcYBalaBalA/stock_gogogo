"""
Yahoo Finance API 封装服务
提供港股和美股的板块、股票数据获取功能

注意: 如果无法访问 Yahoo Finance API，系统会自动使用模拟数据进行演示
"""
import yfinance as yf
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import logging
import time
import random
import os

logging.basicConfig(level=logging.WARNING)
logger = logging.getLogger(__name__)

# 是否使用模拟数据 (当API不可用时自动启用)
USE_MOCK_DATA = os.environ.get('USE_MOCK_DATA', 'false').lower() == 'true'


class YahooFinanceService:
    """Yahoo Finance 数据服务"""

    def __init__(self):
        self._api_available = None

    def _check_api_available(self) -> bool:
        """检查 API 是否可用"""
        if self._api_available is not None:
            return self._api_available

        try:
            import yfinance as yf
            ticker = yf.Ticker("AAPL")
            hist = ticker.history(period="5d")
            self._api_available = len(hist) > 0
        except:
            self._api_available = False

        if not self._api_available:
            logger.warning("Yahoo Finance API 不可用，将使用模拟数据")
        return self._api_available

    # 港股主要板块及其成分股 (使用更稳定的代码)
    HK_SECTORS = {
        "科技": ["0700.HK", "9988.HK", "3690.HK", "1810.HK", "2318.HK"],
        "金融": ["0939.HK", "1398.HK", "2628.HK", "2388.HK", "0001.HK"],
        "地产": ["0018.HK", "1109.HK", "1177.HK", "0813.HK", "9608.HK"],
        "消费": ["2269.HK", "2020.HK", "1919.HK", "1515.HK", "0831.HK"],
        "医药": ["2266.HK", "1177.HK", "1548.HK", "2259.HK", "6618.HK"],
        "能源": ["0883.HK", "0857.HK", "1171.HK", "1088.HK", "0968.HK"],
        "通信": ["0762.HK", "0552.HK", "1038.HK", "0788.HK", "1821.HK"],
        "工业": ["0659.HK", "1800.HK", "0175.HK", "2319.HK", "1093.HK"],
    }

    # 美股主要板块及其成分股
    US_SECTORS = {
        "科技": ["AAPL", "MSFT", "GOOGL", "META", "NVDA", "AMD", "INTC", "ORCL"],
        "金融": ["JPM", "BAC", "WFC", "GS", "MS", "C", "BLK", "AXP"],
        "医疗": ["UNH", "JNJ", "PFE", "ABBV", "LLY", "TMO", "ABT", "MRK"],
        "消费": ["AMZN", "TSLA", "WMT", "HD", "MCD", "NKE", "SBUX", "COST"],
        "能源": ["XOM", "CVX", "COP", "SLB", "EOG", "MPC", "PSX", "VLO"],
        "工业": ["CAT", "BA", "HON", "UPS", "GE", "RTX", "LMT", "DE"],
        "通信": ["V", "MA", "T", "TMUS", "CMCSA", "DIS", "NFLX", "CHTR"],
        "房地产": ["PLD", "AMT", "EQIX", "CCI", "SPG", "O", "WELL", "DLR"],
    }

    # 时间周期映射
    PERIOD_MAP = {
        "1year": "1y",
        "3month": "3mo",
        "1month": "1mo",
        "1week": "5d"
    }

    def get_sectors(self, market: str) -> List[str]:
        """获取板块列表"""
        if market.upper() == "HK":
            return list(self.HK_SECTORS.keys())
        elif market.upper() == "US":
            return list(self.US_SECTORS.keys())
        return []

    def get_stocks_in_sector(self, market: str, sector: str) -> List[str]:
        """获取指定板块的股票列表"""
        if market.upper() == "HK":
            return self.HK_SECTORS.get(sector, [])
        elif market.upper() == "US":
            return self.US_SECTORS.get(sector, [])
        return []

    def get_all_stocks(self, market: str) -> List[str]:
        """获取市场所有股票"""
        stocks = []
        sectors = self.get_sectors(market)
        for sector in sectors:
            stocks.extend(self.get_stocks_in_sector(market, sector))
        return list(set(stocks))

    def fetch_stock_data(self, symbol: str, period: str = "1y", retries: int = 1) -> Optional[Dict]:
        """获取单只股票的历史数据"""

        # 检查 API 是否可用，如果不可用直接使用模拟数据
        if not self._check_api_available():
            return self._create_mock_data(symbol, period)

        # 添加随机延迟，避免请求过快
        time.sleep(random.uniform(0.3, 0.8))

        for attempt in range(retries):
            try:
                ticker = yf.Ticker(symbol)
                hist = ticker.history(period=period)

                if hist.empty:
                    logger.warning(f"No data for {symbol}")
                    return self._create_mock_data(symbol, period)

                # 计算涨跌
                current_price = hist['Close'].iloc[-1]
                start_price = hist['Close'].iloc[0]
                change_percent = ((current_price - start_price) / start_price) * 100

                # 获取股票信息
                try:
                    info = ticker.info
                    company_name = info.get('shortName', symbol)
                    sector = info.get('sector', 'Unknown')
                except:
                    company_name = symbol
                    sector = 'Unknown'

                return {
                    "symbol": symbol,
                    "name": company_name,
                    "sector": sector,
                    "current_price": float(current_price),
                    "start_price": float(start_price),
                    "change_percent": round(change_percent, 2),
                    "history": [
                        {
                            "date": str(date.date()),
                            "open": float(row['Open']),
                            "high": float(row['High']),
                            "low": float(row['Low']),
                            "close": float(row['Close']),
                            "volume": int(row['Volume'])
                        }
                        for date, row in hist.iterrows()
                    ]
                }
            except Exception as e:
                if attempt < retries - 1:
                    time.sleep(1)
                    continue
                logger.warning(f"Failed to fetch {symbol} after {retries} attempts: {e}")
                return self._create_mock_data(symbol, period)

        return self._create_mock_data(symbol, period)

    def _create_mock_data(self, symbol: str, period: str) -> Optional[Dict]:
        """创建模拟数据用于测试或数据获取失败时"""
        # 根据symbol生成稳定的随机数种子，确保同一股票数据一致
        seed = sum(ord(c) for c in symbol)
        random.seed(seed)

        # 不同周期有不同的涨跌范围
        period_ranges = {
            "1y": (-20, 35),    # 1年: -20% 到 +35%
            "3mo": (-15, 25),   # 3月: -15% 到 +25%
            "1mo": (-10, 15),   # 1月: -10% 到 +15%
            "5d": (-8, 10)      # 1周: -8% 到 +10%
        }
        p_range = period_ranges.get(period, (-10, 20))
        change = random.uniform(*p_range)

        # 基准价格
        base_price = random.uniform(50, 500)
        current_price = base_price * (1 + change / 100)

        # 生成模拟历史K线数据
        history = self._generate_mock_history(period, base_price, current_price)

        # 模拟股票名称映射
        name_map = {
            "AAPL": "苹果公司", "MSFT": "微软", "GOOGL": "Alphabet", "META": "Meta",
            "NVDA": "英伟达", "AMD": "AMD", "INTC": "英特尔", "ORCL": "甲骨文",
            "JPM": "摩根大通", "BAC": "美国银行", "WFC": "富国银行", "GS": "高盛",
            "UNH": "联合健康", "JNJ": "强生", "PFE": "辉瑞", "AMZN": "亚马逊",
            "TSLA": "特斯拉", "WMT": "沃尔玛", "HD": "家得宝", "MCD": "麦当劳",
            "XOM": "埃克森美孚", "CVX": "雪佛龙", "CAT": "卡特彼勒", "BA": "波音",
            "0700.HK": "腾讯控股", "9988.HK": "阿里巴巴", "3690.HK": "美团",
            "0939.HK": "建设银行", "1398.HK": "工商银行", "0018.HK": "联合地产",
            "1109.HK": "华润置地", "2269.HK": "农夫山泉", "2020.HK": "海底捞",
            "0762.HK": "中国联通", "0659.HK": "中国电信", "1800.HK": "中国交建"
        }

        return {
            "symbol": symbol,
            "name": name_map.get(symbol, symbol),
            "sector": "Unknown",
            "current_price": round(current_price, 2),
            "start_price": round(base_price, 2),
            "change_percent": round(change, 2),
            "history": history
        }

    def _generate_mock_history(self, period: str, start_price: float, end_price: float) -> List[Dict]:
        """生成模拟历史K线数据"""
        # 根据周期确定天数
        days_map = {
            "1y": 252,   # 1年约252个交易日
            "3mo": 63,   # 3月约63个交易日
            "1mo": 21,   # 1月约21个交易日
            "5d": 5      # 1周5个交易日
        }
        days = days_map.get(period, 60)

        history = []
        current_price = start_price
        price_step = (end_price - start_price) / days

        for i in range(days):
            # 加上随机波动
            volatility = random.uniform(-0.02, 0.02)
            daily_change = price_step + (current_price * volatility)
            current_price = max(current_price + daily_change, 1)  # 防止价格变为负数

            # 生成当日的开盘价和收盘价（让它们有差异）
            open_price = current_price
            daily_return = random.uniform(-0.03, 0.03)  # 当日涨跌幅 -3% 到 +3%
            close_price = open_price * (1 + daily_return)

            # 最高价和最低价
            high_price = max(open_price, close_price) * random.uniform(1.00, 1.02)
            low_price = min(open_price, close_price) * random.uniform(0.98, 1.00)

            history.append({
                "date": f"2025-{12-(i//21):02d}-{21-(i%21):02d}" if i < 252 else f"2026-{i//21:02d}-{i%21+1:02d}",
                "open": round(open_price, 2),
                "high": round(high_price, 2),
                "low": round(low_price, 2),
                "close": round(close_price, 2),
                "volume": int(random.uniform(1000000, 10000000))
            })

        return history

    def fetch_sector_data(self, market: str, sector: str, period: str = "1y") -> Optional[Dict]:
        """获取板块数据（基于成分股平均）"""
        stocks = self.get_stocks_in_sector(market, sector)
        if not stocks:
            return None

        sector_data = {
            "market": market.upper(),
            "sector_name": sector,
            "stocks": stocks,
            "periods": {}
        }

        for period_key, period_value in self.PERIOD_MAP.items():
            stock_changes = []
            for symbol in stocks:
                data = self.fetch_stock_data(symbol, period_value)
                if data:
                    stock_changes.append(data['change_percent'])

            if stock_changes:
                avg_change = sum(stock_changes) / len(stock_changes)
                sector_data["periods"][period_key] = {
                    "change_percent": round(avg_change, 2),
                    "stock_count": len(stock_changes)
                }

        return sector_data

    def fetch_all_sectors_data(self, market: str) -> List[Dict]:
        """获取所有板块数据"""
        sectors = self.get_sectors(market)
        result = []
        for sector in sectors:
            data = self.fetch_sector_data(market, sector)
            if data:
                result.append(data)
        return result

    def fetch_all_stocks_data(self, market: str) -> List[Dict]:
        """获取所有股票数据（不含历史K线）"""
        stocks = self.get_all_stocks(market)
        result = []
        for symbol in stocks:
            for period_key, period_value in self.PERIOD_MAP.items():
                data = self.fetch_stock_data(symbol, period_value)
                if data:
                    # 只保留 periods 信息以减少数据量
                    stock_data = {
                        "symbol": data["symbol"],
                        "name": data["name"],
                        "sector": data["sector"],
                        "current_price": data["current_price"],
                        "periods": {}
                    }

                    # 获取各个周期的数据
                    for p_key, p_val in self.PERIOD_MAP.items():
                        d = self.fetch_stock_data(symbol, p_val)
                        if d:
                            stock_data["periods"][p_key] = {
                                "change_percent": d["change_percent"],
                                "current_price": d["current_price"]
                            }

                    if stock_data["periods"]:
                        result.append(stock_data)
                    break  # 只获取一次基本数据
        return result

    def fetch_all_stocks_history(self, market: str, period: str = "1y") -> Dict:
        """获取所有股票的历史K线数据"""
        stocks = self.get_all_stocks(market)
        result = {}

        for symbol in stocks:
            data = self.fetch_stock_data(symbol, period)
            if data and data.get("history"):
                result[symbol] = {
                    "name": data["name"],
                    "sector": data["sector"],
                    "history": data["history"]
                }
            # 添加延迟避免请求过快
            time.sleep(random.uniform(0.1, 0.3))

        return result
