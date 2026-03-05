/**
 * 股票走势分析应用 - 主逻辑
 */

class StockApp {
    constructor(market) {
        this.market = market;
        this.currentPeriod = '1year';
        this.data = {
            sectors: [],
            stocks: [],
            analysis: null
        };
    }

    /**
     * 初始化应用
     */
    async init() {
        await this.loadData();
        this.setupEventListeners();
    }

    /**
     * 设置事件监听
     */
    setupEventListeners() {
        // 窗口大小变化时重新渲染图表
        window.addEventListener('resize', () => {
            if (this.data.sectors.length > 0) {
                this.renderCharts();
            }
        });
    }

    /**
     * 加载数据
     */
    async loadData() {
        try {
            // 显示加载状态
            showLoading('topSectors');
            showLoading('topStocks');

            // 并行获取所有数据
            const [sectorsData, stocksData, analysisData, heatmapData] = await Promise.all([
                API.getSectors(this.market),
                API.getStocks(this.market),
                API.getAnalysis(this.market, this.currentPeriod),
                API.getHeatmapData(this.market, this.currentPeriod)
            ]);

            this.data.sectors = sectorsData.data || [];
            this.data.stocks = stocksData.data || [];
            this.data.analysis = analysisData;
            this.data.heatmap = heatmapData || [];

            // 渲染界面
            this.renderCharts();
            this.renderAnalysis();
            this.updateLastUpdated(sectorsData.updated_at);

        } catch (error) {
            console.error('加载数据失败:', error);
            showError('topSectors', '加载数据失败，请刷新重试');
            showError('topStocks', '加载数据失败，请刷新重试');
        }
    }

    /**
     * 渲染图表
     */
    renderCharts() {
        // 渲染折线图（使用柱状图展示各板块涨跌）
        renderLineChart(this.data.heatmap, this.currentPeriod);

        // 渲染热力图
        renderHeatmap(this.data.heatmap);
    }

    /**
     * 渲染分析结果
     */
    renderAnalysis() {
        const analysis = this.data.analysis;

        if (!analysis || !analysis.top_sectors) {
            showError('topSectors', '暂无分析数据');
            showError('topStocks', '暂无分析数据');
            return;
        }

        // 更新时间段标签
        const periodLabels = {
            '1year': '1年',
            '3month': '3月',
            '1month': '1月',
            '1week': '1周'
        };
        document.getElementById('periodLabel').textContent = periodLabels[this.currentPeriod];

        // 渲染 TOP 板块
        renderTopList('topSectors', analysis.top_sectors, 'sector');

        // 渲染 TOP 股票
        renderTopList('topStocks', analysis.top_stocks, 'stock');
    }

    /**
     * 更新最后更新时间
     */
    updateLastUpdated(updatedAt) {
        const element = document.getElementById('lastUpdated');
        if (updatedAt) {
            const date = new Date(updatedAt);
            element.textContent = `更新时间: ${date.toLocaleString('zh-CN')}`;
        }
    }

    /**
     * 切换时间段
     */
    async changePeriod(period) {
        if (period === this.currentPeriod) return;

        this.currentPeriod = period;

        // 更新按钮状态
        document.querySelectorAll('.time-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.period === period);
        });

        // 显示加载状态
        showLoading('topSectors');
        showLoading('topStocks');

        try {
            // 获取新时间段的数据
            const [analysisData, heatmapData] = await Promise.all([
                API.getAnalysis(this.market, period),
                API.getHeatmapData(this.market, period)
            ]);

            this.data.analysis = analysisData;
            this.data.heatmap = heatmapData || [];

            // 重新渲染
            this.renderCharts();
            this.renderAnalysis();

        } catch (error) {
            console.error('切换时间段失败:', error);
            showError('topSectors', '加载数据失败');
            showError('topStocks', '加载数据失败');
        }
    }

    /**
     * 刷新数据
     */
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

// 全局函数供 HTML 调用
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

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    // 从 URL 或页面确定市场
    const path = window.location.pathname;
    const market = path.includes('us.html') ? 'US' : 'HK';
    window.app = new StockApp(market);
});
