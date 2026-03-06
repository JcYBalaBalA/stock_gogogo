/**
 * Chart.js 图表渲染模块 - V2版本
 * X轴: 时间, Y轴: 当日涨跌幅度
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
 * 渲染板块走势图
 * X轴: 时间, Y轴: 当日涨跌百分比
 */
function renderSectorChart(sectorsData, historyData, selectedSectors) {
    const ctx = document.getElementById('sectorChart').getContext('2d');

    if (sectorChartInstance) {
        sectorChartInstance.destroy();
    }

    if (!sectorsData || sectorsData.length === 0) return;

    // 收集所有日期
    const allDates = new Set();
    const sectorDailyChanges = {};

    selectedSectors.forEach(sectorName => {
        const sector = sectorsData.find(s => s.sector_name === sectorName);
        if (!sector) return;

        sectorDailyChanges[sectorName] = [];

        // 获取该板块所有股票的历史数据
        const stocks = sector.stocks || [];
        stocks.forEach(symbol => {
            const stockHistory = historyData[symbol];
            if (stockHistory && stockHistory.history) {
                stockHistory.history.forEach(h => {
                    allDates.add(h.date);
                });
            }
        });
    });

    // 排序日期
    const sortedDates = Array.from(allDates).sort();

    // 计算每个板块每天的平均涨跌幅
    selectedSectors.forEach(sectorName => {
        const sector = sectorsData.find(s => s.sector_name === sectorName);
        if (!sector) return;

        const stocks = sector.stocks || [];
        const dailyChanges = [];

        sortedDates.forEach(date => {
            let dayChange = 0;
            let count = 0;

            stocks.forEach(symbol => {
                const stockHistory = historyData[symbol];
                if (stockHistory && stockHistory.history) {
                    const dayData = stockHistory.history.find(h => h.date === date);
                    if (dayData) {
                        // 计算当日涨跌 = (收盘价 - 开盘价) / 开盘价 * 100
                        const change = ((dayData.close - dayData.open) / dayData.open) * 100;
                        dayChange += change;
                        count++;
                    }
                }
            });

            dailyChanges.push(count > 0 ? dayChange / count : null);
        });

        sectorDailyChanges[sectorName] = dailyChanges;
    });

    // 创建数据集
    const datasets = selectedSectors.map((sectorName, index) => ({
        label: sectorName,
        data: sectorDailyChanges[sectorName] || [],
        borderColor: SECTOR_COLORS[index % SECTOR_COLORS.length],
        backgroundColor: 'transparent',
        borderWidth: 2,
        tension: 0.1,
        pointRadius: 1,
        pointHoverRadius: 5,
        fill: false
    }));

    sectorChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sortedDates,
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
                        padding: 15
                    }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            return context[0].label;
                        },
                        label: function(context) {
                            const value = context.parsed.y;
                            if (value === null) return `${context.dataset.label}: 无数据`;
                            return `${context.dataset.label}: ${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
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
                    },
                    title: {
                        display: true,
                        text: '当日涨跌幅度 (%)',
                        color: '#a0a0a0'
                    }
                },
                x: {
                    grid: { display: false },
                    ticks: {
                        color: '#a0a0a0',
                        maxTicksLimit: 20
                    },
                    title: {
                        display: true,
                        text: '日期',
                        color: '#a0a0a0'
                    }
                }
            }
        }
    });
}

/**
 * 渲染个股走势图
 * X轴: 时间, Y轴: 当日涨跌幅度
 */
function renderStockChart(stocksData, historyData, selectedSymbols) {
    const ctx = document.getElementById('stockChart').getContext('2d');

    if (stockChartInstance) {
        stockChartInstance.destroy();
    }

    if (!selectedSymbols || selectedSymbols.length === 0) return;

    // 收集所有日期
    const allDates = new Set();
    selectedSymbols.forEach(symbol => {
        const stockHistory = historyData[symbol];
        if (stockHistory && stockHistory.history) {
            stockHistory.history.forEach(h => {
                allDates.add(h.date);
            });
        }
    });

    const sortedDates = Array.from(allDates).sort();

    // 创建数据集
    const datasets = selectedSymbols.map((symbol, index) => {
        const stockHistory = historyData[symbol];
        const stockName = stockHistory?.name || symbol;

        const dailyChanges = sortedDates.map(date => {
            if (!stockHistory || !stockHistory.history) return null;

            const dayData = stockHistory.history.find(h => h.date === date);
            if (!dayData) return null;

            // 计算当日涨跌 = (收盘价 - 开盘价) / 开盘价 * 100
            return ((dayData.close - dayData.open) / dayData.open) * 100;
        });

        return {
            label: `${stockName} (${symbol})`,
            data: dailyChanges,
            borderColor: SECTOR_COLORS[index % SECTOR_COLORS.length],
            backgroundColor: 'transparent',
            borderWidth: 2,
            tension: 0.1,
            pointRadius: 1,
            pointHoverRadius: 5,
            fill: false
        };
    });

    stockChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sortedDates,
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
                        padding: 15
                    }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            return context[0].label;
                        },
                        label: function(context) {
                            const value = context.parsed.y;
                            const raw = context.raw;

                            if (value === null) return `${context.dataset.label}: 无数据`;

                            // 获取原始价格数据
                            const symbol = selectedSymbols[context.datasetIndex];
                            const stockHistory = historyData[symbol];
                            const date = context.label;
                            const dayData = stockHistory?.history?.find(h => h.date === date);

                            let label = `${context.dataset.label}: ${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
                            if (dayData) {
                                label += `\n开盘: ${dayData.open.toFixed(2)} 收盘: ${dayData.close.toFixed(2)}`;
                            }
                            return label;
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
                    },
                    title: {
                        display: true,
                        text: '当日涨跌幅度 (%)',
                        color: '#a0a0a0'
                    }
                },
                x: {
                    grid: { display: false },
                    ticks: {
                        color: '#a0a0a0',
                        maxTicksLimit: 20
                    },
                    title: {
                        display: true,
                        text: '日期',
                        color: '#a0a0a0'
                    }
                }
            }
        }
    });
}

/**
 * 渲染涨幅/跌幅榜
 */
function renderTopList(elementId, data) {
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
            <span class="top-name">${item.name}</span>
            <span class="top-change ${changeClass}">${changeSymbol}${change.toFixed(2)}%</span>
        `;

        container.appendChild(li);
    });
}

/**
 * 生成板块复选框
 */
function renderSectorCheckboxes(sectors, selectedSectors, onChange) {
    const container = document.getElementById('sectorCheckboxes');
    container.innerHTML = '';

    sectors.forEach((sector, index) => {
        const label = document.createElement('label');
        label.className = 'sector-checkbox';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = sector.sector_name;
        checkbox.checked = selectedSectors.includes(sector.sector_name);
        checkbox.onchange = () => onChange();

        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(sector.sector_name));
        container.appendChild(label);
    });
}

/**
 * 生成股票复选框
 */
function renderStockCheckboxes(stocks, sectorStocks) {
    const container = document.getElementById('stockCheckboxes');
    container.innerHTML = '';

    if (!sectorStocks || sectorStocks.length === 0) {
        container.innerHTML = '<span style="color: var(--text-secondary)">请先选择板块</span>';
        return;
    }

    const stockDetails = stocks.filter(s => sectorStocks.includes(s.symbol));

    if (stockDetails.length === 0) {
        container.innerHTML = '<span style="color: var(--text-secondary)">该板块暂无股票数据</span>';
        return;
    }

    stockDetails.forEach((stock, index) => {
        const label = document.createElement('label');
        label.className = 'stock-checkbox';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = stock.symbol;
        checkbox.checked = true; // 默认全选
        checkbox.onchange = () => updateStockChart();

        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(`${stock.name} (${stock.symbol})`));
        container.appendChild(label);
    });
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

/**
 * 渲染热力图
 * 显示各板块在不同时间段的涨跌情况
 */
function renderHeatmap(sectorsData, stocksData) {
    const container = document.getElementById('heatmapContainer');
    if (!container) return;

    if (!sectorsData || sectorsData.length === 0) {
        container.innerHTML = '<div class="loading">暂无数据</div>';
        return;
    }

    // 时间周期
    const periods = [
        { key: '1week', label: '1周' },
        { key: '1month', label: '1月' },
        { key: '3month', label: '3月' },
        { key: '1year', label: '1年' }
    ];

    // 构建表格数据
    let html = '<table class="heatmap-table"><thead><tr><th>板块</th>';
    periods.forEach(p => {
        html += `<th>${p.label}</th>`;
    });
    html += '</tr></thead><tbody>';

    // 按涨跌幅排序
    const sortedSectors = [...sectorsData].sort((a, b) => {
        const aChange = a.periods?.['1year']?.change_percent || 0;
        const bChange = b.periods?.['1year']?.change_percent || 0;
        return bChange - aChange;
    });

    sortedSectors.forEach(sector => {
        html += `<tr><td>${sector.sector_name}</td>`;
        periods.forEach(p => {
            const change = sector.periods?.[p.key]?.change_percent || 0;
            const color = getHeatmapColor(change);
            html += `<td class="heatmap-cell" style="background: ${color}">${change >= 0 ? '+' : ''}${change.toFixed(1)}%</td>`;
        });
        html += '</tr>';
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

/**
 * 根据涨跌百分比获取热力图颜色
 */
function getHeatmapColor(change) {
    // 从深绿(-10%)到深红(+10%)
    if (change <= -5) return 'rgba(0, 210, 106, 0.9)';   // 深涨(绿)
    if (change <= -3) return 'rgba(0, 210, 106, 0.6)';   // 中涨
    if (change <= -1) return 'rgba(0, 210, 106, 0.3)';   // 浅涨
    if (change < 1) return 'rgba(255, 255, 255, 0.1)';   // 持平
    if (change < 3) return 'rgba(255, 71, 87, 0.3)';     // 浅跌
    if (change < 5) return 'rgba(255, 71, 87, 0.6)';    // 中跌
    return 'rgba(255, 71, 87, 0.9)';                     // 深跌(红)
}
