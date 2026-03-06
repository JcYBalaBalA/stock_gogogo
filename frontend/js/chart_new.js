/**
 * Chart.js 图表渲染模块 - 新版
 */

// 全局图表实例
let sectorChartInstance = null;
let stockChartInstance = null;

// 板块颜色
const SECTOR_COLORS = [
    '#e94560', '#00d26a', '#3498db', '#f39c12', '#9b59b6',
    '#1abc9c', '#e74c3c', '#34495e', '#16a085', '#c0392b'
];

/**
 * 渲染板块折线图
 */
function renderSectorChart(sectorsData, period) {
    const ctx = document.getElementById('sectorChart').getContext('2d');

    if (sectorChartInstance) {
        sectorChartInstance.destroy();
    }

    // 准备数据 - 每个板块一条线
    const labels = [];
    const datasets = [];

    sectorsData.forEach((sector, index) => {
        const periodData = sector.periods[period];
        if (periodData) {
            // 简单显示当前涨跌幅
            datasets.push({
                label: sector.sector_name,
                data: [periodData.change_percent],
                borderColor: SECTOR_COLORS[index % SECTOR_COLORS.length],
                backgroundColor: SECTOR_COLORS[index % SECTOR_COLORS.length] + '20',
                borderWidth: 2,
                tension: 0.3
            });
        }
    });

    sectorChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sectorsData.map(s => s.sector_name),
            datasets: [{
                label: '涨跌幅 (%)',
                data: sectorsData.map(s => s.periods[period]?.change_percent || 0),
                backgroundColor: sectorsData.map((s, i) => {
                    const change = s.periods[period]?.change_percent || 0;
                    return change >= 0 ? 'rgba(0, 210, 106, 0.3)' : 'rgba(255, 71, 87, 0.3)';
                }),
                borderColor: sectorsData.map((s, i) => {
                    const change = s.periods[period]?.change_percent || 0;
                    return change >= 0 ? '#00d26a' : '#ff4757';
                }),
                borderWidth: 2,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.parsed.y;
                            return `${context.label}: ${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: {
                        color: '#a0a0a0',
                        callback: function(value) { return value + '%'; }
                    }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#a0a0a0' }
                }
            }
        }
    });
}

/**
 * 渲染股票K线/折线图
 */
function renderStockChart(stocksData, selectedSymbols) {
    const container = document.getElementById('stockChartContainer');
    if (!container || container.style.display === 'none') return;

    const ctx = document.getElementById('stockChart').getContext('2d');

    if (stockChartInstance) {
        stockChartInstance.destroy();
    }

    if (!stocksData || Object.keys(stocksData).length === 0) {
        return;
    }

    // 获取所有日期
    let allDates = [];
    const datasets = [];

    selectedSymbols.forEach((symbol, index) => {
        const stock = stocksData[symbol];
        if (stock && stock.history) {
            const dates = stock.history.map(h => h.date);
            if (dates.length > allDates.length) {
                allDates = dates;
            }
        }
    });

    selectedSymbols.forEach((symbol, index) => {
        const stock = stocksData[symbol];
        if (stock && stock.history) {
            // 创建日期到价格的映射
            const priceMap = {};
            stock.history.forEach(h => {
                priceMap[h.date] = h.close;
            });

            // 按顺序填充数据
            const data = allDates.map(date => priceMap[date]);

            datasets.push({
                label: stock.name || symbol,
                data: data,
                borderColor: SECTOR_COLORS[index % SECTOR_COLORS.length],
                backgroundColor: 'transparent',
                borderWidth: 2,
                tension: 0.1,
                pointRadius: 0,
                pointHoverRadius: 4
            });
        }
    });

    if (datasets.length === 0) return;

    stockChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: allDates,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        color: '#a0a0a0',
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.parsed.y;
                            return `${context.dataset.label}: ${value ? value.toFixed(2) : 'N/A'}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: { color: '#a0a0a0' }
                },
                x: {
                    grid: { display: false },
                    ticks: {
                        color: '#a0a0a0',
                        maxTicksLimit: 10
                    }
                }
            }
        }
    });
}

/**
 * 渲染涨幅/跌幅榜
 */
function renderTopList(elementId, data, isGainers = true) {
    const container = document.getElementById(elementId);
    container.innerHTML = '';

    if (!data || data.length === 0) {
        container.innerHTML = '<li class="top-item">暂无数据</li>';
        return;
    }

    const rankClasses = ['gold', 'silver', 'bronze', '', '', '', '', ''];

    data.slice(0, 8).forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'top-item';

        const change = item.change_percent || 0;
        const changeClass = change >= 0 ? 'up' : 'down';
        const changeSymbol = change >= 0 ? '+' : '';

        li.innerHTML = `
            <span class="top-rank ${rankClasses[index]}">${index + 1}</span>
            <span class="top-name">${item.name || item.sector_name}</span>
            <span class="top-symbol">${item.symbol || ''}</span>
            <span class="top-change ${changeClass}">${changeSymbol}${change.toFixed(2)}%</span>
        `;

        container.appendChild(li);
    });
}

/**
 * 生成板块复选框
 */
function renderSectorCheckboxes(sectors, checkedSectors, onChange) {
    const container = document.getElementById('sectorCheckboxes');
    container.innerHTML = '';

    sectors.forEach((sector, index) => {
        const label = document.createElement('label');
        label.className = 'sector-checkbox';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = sector.sector_name;
        checkbox.checked = checkedSectors.includes(sector.sector_name);
        checkbox.onchange = () => onChange();

        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(sector.sector_name));
        container.appendChild(label);
    });
}

/**
 * 生成股票复选框
 */
function renderStockCheckboxes(stocks, selectedSector, checkedSymbols, onChange) {
    const container = document.getElementById('stockCheckboxes');
    container.innerHTML = '';

    if (!stocks || !selectedSector) {
        container.innerHTML = '<span style="color: var(--text-secondary)">请先选择板块</span>';
        return;
    }

    // 从 sectors 数据中获取板块-股票映射
    if (typeof window.getSectorStocks === 'function') {
        const sectorStocks = window.getSectorStocks(selectedSector);
        if (!sectorStocks || sectorStocks.length === 0) {
            container.innerHTML = '<span style="color: var(--text-secondary)">该板块暂无股票数据</span>';
            return;
        }

        // 获取这些股票的详细信息
        const stockDetails = stocks.filter(s => sectorStocks.includes(s.symbol));

        stockDetails.forEach((stock, index) => {
            const label = document.createElement('label');
            label.className = 'stock-checkbox';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = stock.symbol;
            checkbox.checked = checkedSymbols.includes(stock.symbol);
            checkbox.onchange = () => onChange();

            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(`${stock.name} (${stock.symbol})`));
            container.appendChild(label);
        });
    } else {
        // 后备方案：显示所有股票
        stocks.slice(0, 10).forEach((stock, index) => {
            const label = document.createElement('label');
            label.className = 'stock-checkbox';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = stock.symbol;
            checkbox.checked = checkedSymbols.includes(stock.symbol);
            checkbox.onchange = () => onChange();

            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(`${stock.name} (${stock.symbol})`));
            container.appendChild(label);
        });
    }
}

// 板块-股票映射（用于前端快速查找）
let stockSectorMap = {};

function buildStockSectorMap(sectors) {
    stockSectorMap = {};
    sectors.forEach(sector => {
        sector.stocks.forEach(stock => {
            stockSectorMap[stock] = sector.sector_name;
        });
    });
}

function getStockSectorInfo(symbol) {
    return stockSectorMap[symbol] ? { sector: stockSectorMap[symbol] } : null;
}

/**
 * 更新加载状态
 */
function showLoading(elementId) {
    const container = document.getElementById(elementId);
    if (container) {
        container.innerHTML = '<li class="loading"><div class="spinner"></div></li>';
    }
}

/**
 * 显示错误信息
 */
function showError(elementId, message) {
    const container = document.getElementById(elementId);
    if (container) {
        container.innerHTML = `<li class="error-message">${message}</li>`;
    }
}
