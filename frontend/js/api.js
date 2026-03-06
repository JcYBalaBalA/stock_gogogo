/**
 * API 调用模块
 */

const API = {
    baseUrl: '',

    /**
     * 获取板块数据
     */
    async getSectors(market, refresh = false) {
        const url = `${this.baseUrl}/api/sectors/${market}${refresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        return await response.json();
    },

    /**
     * 获取股票数据
     */
    async getStocks(market, refresh = false) {
        const url = `${this.baseUrl}/api/stocks/${market}${refresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        return await response.json();
    },

    /**
     * 获取分析结果
     */
    async getAnalysis(market, period = null, refresh = false) {
        let url = `${this.baseUrl}/api/analysis/${market}`;
        const params = [];
        if (period) params.push(`period=${period}`);
        if (refresh) params.push('refresh=true');
        if (params.length > 0) url += '?' + params.join('&');

        const response = await fetch(url);
        return await response.json();
    },

    /**
     * 获取折线图数据
     */
    async getLineChartData(market, period) {
        const url = `${this.baseUrl}/api/line-chart/${market}?period=${period}`;
        const response = await fetch(url);
        return await response.json();
    },

    /**
     * 获取热力图数据
     */
    async getHeatmapData(market, period) {
        const url = `${this.baseUrl}/api/heatmap/${market}?period=${period}`;
        const response = await fetch(url);
        return await response.json();
    },

    /**
     * 刷新数据
     */
    async refreshData(market) {
        const response = await fetch(`${this.baseUrl}/api/refresh/${market}`, {
            method: 'POST'
        });
        return await response.json();
    },

    /**
     * 获取缓存信息
     */
    async getCacheInfo(market) {
        const response = await fetch(`${this.baseUrl}/api/cache/${market}`);
        return await response.json();
    },

    /**
     * 获取股票历史K线数据
     */
    async getStocksHistory(market, period = '1y', refresh = false) {
        const url = `${this.baseUrl}/api/history/${market}?period=${period}${refresh ? '&refresh=true' : ''}`;
        const response = await fetch(url);
        return await response.json();
    }
};
