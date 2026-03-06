/**
 * 股票走势分析应用 - 新版主逻辑
 */

class StockApp {
    constructor(market) {
        this.market = market;
        this.currentPeriod = '1year';
        this.data = {
            sectors: [],
            stocks: [],
            history: {}
        };
        this.selectedSector = null;
        this.selectedStocks = [];
    }

    async init() {
        await this.loadData();
    }

    async loadData() {
        try {
            showLoading('topGainers');
            showLoading('topLosers');

            // 并行获取数据
            const [sectorsData, stocksData, historyData] = await Promise.all([
                API.getSectors(this.market),
                API.getStocks(this.market),
                API.getStocksHistory(this.market, '1y')
            ]);

            this.data.sectors = sectorsData.data || [];
            this.data.stocks = stocksData.data || [];
            this.data.history = historyData.data || {};

            this.render();
        } catch (error) {
            console.error('加载数据失败:', error);
            showError('topGainers', '加载数据失败，请刷新重试');
            showError('topLosers', '加载数据失败，请刷新重试');
        }
    }

    render() {
        this.renderTopLists();
        this.renderSectorChart();
        this.initSectorSelect();
        this.updateLastUpdated();
    }

    renderTopLists() {
        const period = this.currentPeriod;

        // 从 stocks 中提取 change_percent
        const allStocks = this.data.stocks.map(s => ({
            ...s,
            change_percent: s.periods?.[period]?.change_percent || 0
        }));

        // 按涨跌幅排序
        allStocks.sort((a, b) => b.change_percent - a.change_percent);

        // 涨幅榜（正数）
        const gainers = allStocks.filter(s => s.change_percent > 0);
        renderTopList('topGainers', gainers);

        // 跌幅榜（负数）
        const losers = allStocks.filter(s => s.change_percent < 0);
        losers.sort((a, b) => a.change_percent - b.change_percent);
        renderTopList('topLosers', losers);
    }

    renderSectorChart() {
        renderSectorChart(this.data.sectors, this.currentPeriod);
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

        // 重新渲染
        this.renderTopLists();
        this.renderSectorChart();
    }

    async refreshData() {
        const btn = document.querySelector('.btn-refresh');
        btn.disabled = true;
        btn.textContent = '刷新中...';

        try {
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
        document.getElementById('stockChartContainer').style.display = 'none';
        return;
    }

    // 渲染股票复选框
    const stocks = window.app.data.stocks;
    renderStockCheckboxes(stocks, selected, [], () => {
        updateStockChart();
    });
}

function updateStockChart() {
    const checkboxes = document.querySelectorAll('#stockCheckboxes input:checked');
    const selectedSymbols = Array.from(checkboxes).map(cb => cb.value);

    if (selectedSymbols.length === 0) {
        document.getElementById('stockChartContainer').style.display = 'none';
        return;
    }

    renderStockChart(window.app.data.history, selectedSymbols);
}

function toggleStockChart() {
    const checkbox = document.getElementById('showStockChart');
    const container = document.getElementById('stockChartContainer');

    if (checkbox.checked) {
        container.style.display = 'block';
        updateStockChart();
    } else {
        container.style.display = 'none';
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    const market = path.includes('us.html') ? 'US' : 'HK';
    window.app = new StockApp(market);
    window.app.init();
});
