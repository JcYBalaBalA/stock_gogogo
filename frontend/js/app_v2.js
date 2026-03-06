/**
 * 股票走势分析应用 - V2版本
 */

class StockApp {
    constructor(market) {
        this.market = market;
        this.currentPeriod = '1year';
        this.periodMap = {
            '1year': '1y',
            '3month': '3mo',
            '1month': '1mo',
            '1week': '5d'
        };
        this.data = {
            sectors: [],
            stocks: [],
            history: {}
        };
        this.selectedSectors = [];
        this.selectedSector = null;
    }

    async init() {
        await this.loadData();
    }

    async loadData() {
        try {
            showLoading('sectorGainers');
            showLoading('sectorLosers');
            showLoading('stockGainers');
            showLoading('stockLosers');

            const period = this.periodMap[this.currentPeriod];

            // 并行获取数据
            const [sectorsData, stocksData, historyData] = await Promise.all([
                API.getSectors(this.market),
                API.getStocks(this.market),
                API.getStocksHistory(this.market, period)
            ]);

            this.data.sectors = sectorsData.data || [];
            this.data.stocks = stocksData.data || [];
            this.data.history = historyData.data || {};

            this.render();
        } catch (error) {
            console.error('加载数据失败:', error);
        }
    }

    render() {
        this.renderTopLists();
        this.initSectorSelect();
        this.initSectorCheckboxes();
        this.renderHeatmap();
        this.updateLastUpdated();
    }

    renderHeatmap() {
        renderHeatmap(this.data.sectors, this.data.stocks);
    }

    renderTopLists() {
        // === 板块涨幅/跌幅榜 ===
        const sectorData = this.data.sectors.map(sector => {
            const periodData = sector.periods?.[this.currentPeriod];
            return {
                name: sector.sector_name,
                change_percent: periodData?.change_percent || 0
            };
        });

        // 板块涨幅榜
        const sectorGainers = [...sectorData]
            .filter(s => s.change_percent > 0)
            .sort((a, b) => b.change_percent - a.change_percent);
        renderTopList('sectorGainers', sectorGainers);

        // 板块跌幅榜
        const sectorLosers = [...sectorData]
            .filter(s => s.change_percent < 0)
            .sort((a, b) => a.change_percent - b.change_percent);
        renderTopList('sectorLosers', sectorLosers);

        // === 个股涨幅/跌幅榜 ===
        const stockData = this.data.stocks.map(stock => {
            const periodData = stock.periods?.[this.currentPeriod];
            return {
                name: stock.name || stock.symbol,
                symbol: stock.symbol,
                change_percent: periodData?.change_percent || 0
            };
        });

        // 个股涨幅榜
        const stockGainers = [...stockData]
            .filter(s => s.change_percent > 0)
            .sort((a, b) => b.change_percent - a.change_percent);
        renderTopList('stockGainers', stockGainers);

        // 个股跌幅榜
        const stockLosers = [...stockData]
            .filter(s => s.change_percent < 0)
            .sort((a, b) => a.change_percent - b.change_percent);
        renderTopList('stockLosers', stockLosers);
    }

    initSectorSelect() {
        const select = document.getElementById('sectorSelect');
        select.innerHTML = '<option value="">请选择板块</option>';

        this.data.sectors.forEach(sector => {
            const option = document.createElement('option');
            option.value = sector.sector_name;
            option.textContent = sector.sector_name;
            select.appendChild(option);
        });

        // 导出获取板块股票的方法
        window.getSectorStocks = (sectorName) => {
            const sector = this.data.sectors.find(s => s.sector_name === sectorName);
            return sector ? sector.stocks : [];
        };
    }

    initSectorCheckboxes() {
        // 默认选择所有板块
        if (this.selectedSectors.length === 0) {
            this.selectedSectors = this.data.sectors.map(s => s.sector_name);
        }

        renderSectorCheckboxes(this.data.sectors, this.selectedSectors, () => {
            // 获取当前选中的板块
            const checkboxes = document.querySelectorAll('#sectorCheckboxes input:checked');
            this.selectedSectors = Array.from(checkboxes).map(cb => cb.value);
            this.renderSectorChart();
        });

        this.renderSectorChart();
    }

    renderSectorChart() {
        renderSectorChart(this.data.sectors, this.data.history, this.selectedSectors);
    }

    updateLastUpdated() {
        const element = document.getElementById('lastUpdated');
        element.textContent = `数据已加载`;
    }

    async changePeriod(period) {
        if (period === this.currentPeriod) return;

        this.currentPeriod = period;

        // 更新按钮状态
        document.querySelectorAll('.time-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.period === period);
        });

        // 重新加载数据
        await this.loadData();
    }

    async refreshData() {
        const btn = document.querySelector('.btn-refresh');
        btn.disabled = true;
        btn.textContent = '刷新中...';

        try {
            // 清除历史缓存，重新获取
            await API.refreshData(this.market);
            await this.loadData();
        } catch (error) {
            console.error('刷新数据失败:', error);
            alert('刷新数据失败，请重试');
        } finally {
            btn.disabled = false;
            btn.textContent = '刷新数据';
        }
    }
}

// 全局函数
async function changePeriod(period) {
    if (window.app) {
        await window.app.changePeriod(period);
    }
}

async function refreshData() {
    if (window.app) {
        await window.app.refreshData();
    }
}

function loadSectorStocks() {
    const select = document.getElementById('sectorSelect');
    const selected = select.value;

    if (!selected) {
        document.getElementById('stockCheckboxes').innerHTML = '<span style="color: var(--text-secondary)">请先选择板块</span>';
        return;
    }

    // 获取该板块的股票列表
    const sectorStocks = window.getSectorStocks ? window.getSectorStocks(selected) : [];

    // 渲染股票复选框（默认全选）
    renderStockCheckboxes(window.app.data.stocks, sectorStocks);

    // 渲染股票图表
    updateStockChart();
}

function updateStockChart() {
    const checkboxes = document.querySelectorAll('#stockCheckboxes input:checked');
    const selectedSymbols = Array.from(checkboxes).map(cb => cb.value);

    if (selectedSymbols.length === 0) {
        // 没有选中任何股票，清空图表
        if (stockChartInstance) {
            stockChartInstance.destroy();
            stockChartInstance = null;
        }
        return;
    }

    renderStockChart(window.app.data.stocks, window.app.data.history, selectedSymbols);
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    const market = path.includes('us.html') ? 'US' : 'HK';
    window.app = new StockApp(market);
    window.app.init();
});
