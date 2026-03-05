/**
 * Chart.js 图表渲染模块
 */

// 全局图表实例
let lineChartInstance = null;

/**
 * 渲染折线图
 */
function renderLineChart(data, period) {
    const ctx = document.getElementById('lineChart').getContext('2d');

    // 如果已有图表实例，先销毁
    if (lineChartInstance) {
        lineChartInstance.destroy();
    }

    const labels = data.map(item => item.sector);
    const values = data.map(item => item.change_percent);

    // 生成颜色
    const colors = values.map(v => v >= 0 ? '#00d26a' : '#ff4757');

    lineChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: '涨跌幅 (%)',
                data: values,
                backgroundColor: colors,
                borderColor: colors,
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.parsed.y;
                            return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: '#a0a0a0',
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: '#a0a0a0'
                    }
                }
            }
        }
    });
}

/**
 * 渲染热力图
 */
function renderHeatmap(data) {
    const container = document.getElementById('heatmap');
    container.innerHTML = '';

    if (!data || data.length === 0) {
        container.innerHTML = '<div class="loading">暂无数据</div>';
        return;
    }

    // 找出最大和最小值用于颜色计算
    const values = data.map(d => d.change_percent);
    const maxValue = Math.max(...values);
    const minValue = Math.min(...values);
    const range = maxValue - minValue || 1;

    data.forEach(item => {
        const change = item.change_percent;
        const element = document.createElement('div');
        element.className = 'heatmap-item';

        // 计算颜色
        let bgColor, textColor;
        if (change >= 0) {
            // 上涨 - 绿色系
            const intensity = change / (maxValue || 1);
            bgColor = `rgba(0, 210, 106, ${0.2 + intensity * 0.8})`;
            textColor = '#fff';
        } else {
            // 下跌 - 红色系
            const intensity = Math.abs(change) / (Math.abs(minValue) || 1);
            bgColor = `rgba(255, 71, 87, ${0.2 + intensity * 0.8})`;
            textColor = '#fff';
        }

        element.style.background = bgColor;
        element.style.color = textColor;

        element.innerHTML = `
            <span class="heatmap-label">${item.sector}</span>
            <span class="heatmap-value">${change >= 0 ? '+' : ''}${change.toFixed(2)}%</span>
        `;

        container.appendChild(element);
    });
}

/**
 * 渲染分析结果列表
 */
function renderTopList(elementId, data, type = 'sector') {
    const container = document.getElementById(elementId);
    container.innerHTML = '';

    if (!data || data.length === 0) {
        container.innerHTML = '<li class="top-item">暂无数据</li>';
        return;
    }

    const rankClasses = ['gold', 'silver', 'bronze', '', ''];

    data.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'top-item';

        const rankClass = rankClasses[index] ? `rank-${rankClasses[index]}` : '';
        const changeClass = item.change_percent >= 0 ? 'up' : 'down';
        const changeSymbol = item.change_percent >= 0 ? '+' : '';

        if (type === 'sector') {
            li.innerHTML = `
                <span class="top-rank ${rankClasses[index]}">${index + 1}</span>
                <span class="top-name">${item.sector_name}</span>
                <span class="top-change ${changeClass}">${changeSymbol}${item.change_percent.toFixed(2)}%</span>
            `;
        } else {
            li.innerHTML = `
                <span class="top-rank ${rankClasses[index]}">${index + 1}</span>
                <span class="top-name">${item.name}</span>
                <span class="top-symbol">${item.symbol}</span>
                <span class="top-change ${changeClass}">${changeSymbol}${item.change_percent.toFixed(2)}%</span>
            `;
        }

        container.appendChild(li);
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
