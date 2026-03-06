"""
本地 JSON 数据存储服务
负责数据的持久化和读取
"""
import json
import os
from datetime import datetime
from typing import Dict, List, Optional
from pathlib import Path

# 获取项目根目录
BASE_DIR = Path(__file__).parent.parent
DATA_DIR = BASE_DIR / "data"
SECTORS_DIR = DATA_DIR / "sectors"
STOCKS_DIR = DATA_DIR / "stocks"
HISTORY_DIR = DATA_DIR / "history"  # 股票历史K线数据

# 确保目录存在
SECTORS_DIR.mkdir(parents=True, exist_ok=True)
STOCKS_DIR.mkdir(parents=True, exist_ok=True)
HISTORY_DIR.mkdir(parents=True, exist_ok=True)


class DataStorageService:
    """本地 JSON 数据存储服务"""

    def __init__(self):
        self.cache_duration_hours = 24  # 缓存有效期（小时）

    def _get_market_file(self, data_type: str, market: str) -> Path:
        """获取数据文件路径"""
        if data_type == "sectors":
            return SECTORS_DIR / f"{market.lower()}_sectors.json"
        elif data_type == "stocks":
            return STOCKS_DIR / f"{market.lower()}_stocks.json"
        elif data_type == "analysis":
            return DATA_DIR / f"{market.lower()}_analysis.json"
        elif data_type == "history":
            return HISTORY_DIR / f"{market.lower()}_history.json"
        raise ValueError(f"Unknown data type: {data_type}")

    def _is_cache_valid(self, file_path: Path) -> bool:
        """检查缓存是否有效"""
        if not file_path.exists():
            return False

        # 读取文件修改时间
        mtime = datetime.fromtimestamp(file_path.stat().st_mtime)
        age = datetime.now() - mtime

        return age.total_seconds() < (self.cache_duration_hours * 3600)

    def save_data(self, data_type: str, market: str, data: List[Dict]) -> bool:
        """保存数据到本地文件"""
        try:
            file_path = self._get_market_file(data_type, market)

            # 添加时间戳
            output = {
                "market": market.upper(),
                "updated_at": datetime.now().isoformat(),
                "data": data
            }

            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(output, f, ensure_ascii=False, indent=2)

            return True
        except Exception as e:
            print(f"Error saving data: {e}")
            return False

    def load_data(self, data_type: str, market: str, force_refresh: bool = False) -> Optional[Dict]:
        """从本地文件加载数据"""
        try:
            file_path = self._get_market_file(data_type, market)

            # 检查缓存是否有效
            if not force_refresh and not self._is_cache_valid(file_path):
                return None

            if not file_path.exists():
                return None

            with open(file_path, 'r', encoding='utf-8') as f:
                return json.load(f)

        except Exception as e:
            print(f"Error loading data: {e}")
            return None

    def save_sectors(self, market: str, sectors: List[Dict]) -> bool:
        """保存板块数据"""
        return self.save_data("sectors", market, sectors)

    def load_sectors(self, market: str, force_refresh: bool = False) -> Optional[Dict]:
        """加载板块数据"""
        return self.load_data("sectors", market, force_refresh)

    def save_stocks(self, market: str, stocks: List[Dict]) -> bool:
        """保存股票数据"""
        return self.save_data("stocks", market, stocks)

    def load_stocks(self, market: str, force_refresh: bool = False) -> Optional[Dict]:
        """加载股票数据"""
        return self.load_data("stocks", market, force_refresh)

    def save_analysis(self, market: str, analysis: Dict) -> bool:
        """保存分析结果"""
        try:
            file_path = self._get_market_file("analysis", market)
            output = {
                "market": market.upper(),
                "updated_at": datetime.now().isoformat(),
                "data": analysis
            }
            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(output, f, ensure_ascii=False, indent=2)
            return True
        except Exception as e:
            print(f"Error saving analysis: {e}")
            return False

    def load_analysis(self, market: str, force_refresh: bool = False) -> Optional[Dict]:
        """加载分析结果"""
        return self.load_data("analysis", market, force_refresh)

    def save_history(self, market: str, history_data: Dict) -> bool:
        """保存股票历史K线数据"""
        try:
            file_path = self._get_market_file("history", market)
            output = {
                "market": market.upper(),
                "updated_at": datetime.now().isoformat(),
                "data": history_data
            }
            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(output, f, ensure_ascii=False, indent=2)
            return True
        except Exception as e:
            print(f"Error saving history: {e}")
            return False

    def load_history(self, market: str, force_refresh: bool = False) -> Optional[Dict]:
        """加载股票历史K线数据"""
        return self.load_data("history", market, force_refresh)

    def clear_cache(self, market: str) -> bool:
        """清除指定市场的缓存"""
        try:
            for data_type in ["sectors", "stocks", "analysis"]:
                file_path = self._get_market_file(data_type, market)
                if file_path.exists():
                    file_path.unlink()
            return True
        except Exception as e:
            print(f"Error clearing cache: {e}")
            return False

    def get_cache_info(self, market: str) -> Dict:
        """获取缓存信息"""
        info = {"market": market.upper(), "files": {}}

        for data_type in ["sectors", "stocks", "analysis"]:
            file_path = self._get_market_file(data_type, market)
            if file_path.exists():
                mtime = datetime.fromtimestamp(file_path.stat().st_mtime)
                info["files"][data_type] = {
                    "exists": True,
                    "modified_at": mtime.isoformat(),
                    "size_bytes": file_path.stat().st_size
                }
            else:
                info["files"][data_type] = {"exists": False}

        return info
