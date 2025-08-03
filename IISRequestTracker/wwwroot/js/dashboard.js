"use strict";

// Enhanced Dashboard Controller
class DashboardController {
    constructor() {
        this.connection = null;
        this.charts = {};
        this.autoRefresh = true;
        this.refreshInterval = null;
        this.lastUpdateTime = null;

        this.initializeConnection();
        this.setupEventListeners();
        this.startAutoRefresh();

        // Chart color schemes
        this.colors = {
            primary: '#3b82f6',
            success: '#10b981',
            warning: '#f59e0b',
            danger: '#ef4444',
            info: '#06b6d4',
            purple: '#8b5cf6',
            gradients: {
                blue: ['#3b82f6', '#1d4ed8'],
                green: ['#10b981', '#047857'],
                red: ['#ef4444', '#dc2626'],
                purple: ['#8b5cf6', '#7c3aed'],
                orange: ['#f59e0b', '#d97706'],
                cyan: ['#06b6d4', '#0891b2']
            }
        };
    }

    // Initialize SignalR connection
    initializeConnection() {
        this.connection = new signalR.HubConnectionBuilder()
            .withUrl("/dashboardHub")
            .configureLogging(signalR.LogLevel.Information)
            .build();

        this.connection.start()
            .then(() => {
                console.log('Connected to dashboard hub');
                this.initializeCharts();
                this.requestInitialData();
                this.setupSignalRHandlers();
                this.updateLastUpdateTime();
            })
            .catch(err => console.error('Connection failed:', err));
    }

    // Setup event listeners
    setupEventListeners() {
        // Auto-refresh toggle
        $('#autoRefreshToggle').on('change', (e) => {
            this.autoRefresh = e.target.checked;
            if (this.autoRefresh) {
                this.startAutoRefresh();
            } else {
                this.stopAutoRefresh();
            }
        });

        // Global refresh button
        $('#globalRefresh').on('click', () => {
            this.requestAllData();
            this.animateRefreshButton();
        });

        // Time range buttons
        $('.time-btn').on('click', (e) => {
            const range = parseInt($(e.target).data('range'));
            this.updateTimeRange(range);
            $('.time-btn').removeClass('active');
            $(e.target).addClass('active');
        });

        // Filter controls
        $('#statusFilter, #methodFilter').on('change', () => {
            this.applyRequestFilters();
        });

        // Sort controls
        $('#urlSort').on('change', (e) => {
            this.sortTopUrls(e.target.value);
        });

        // View toggle for client analytics
        $('.toggle-btn').on('click', (e) => {
            $('.toggle-btn').removeClass('active');
            $(e.target).addClass('active');
            const view = $(e.target).data('view');
            this.switchClientView(view);
        });

        // Panel refresh buttons
        $('.panel-refresh').on('click', (e) => {
            const panel = $(e.target).closest('.data-panel');
            this.refreshPanel(panel);
        });

        // Chart expand functionality
        $('.chart-expand').on('click', (e) => {
            this.expandChart(e.target);
        });

        // Keyboard shortcuts
        $(document).on('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 'r':
                        e.preventDefault();
                        this.requestAllData();
                        break;
                    case 'f':
                        e.preventDefault();
                        $('#statusFilter').focus();
                        break;
                }
            }
        });
    }

    // Initialize all charts
    initializeCharts() {
        this.initializeTrafficChart();
        this.initializeMethodChart();
        this.initializeStatusChart();
        this.initializeResponseTimeChart();
        this.initializeSparklines();
    }

    // Initialize main traffic chart
    initializeTrafficChart() {
        const ctx = document.getElementById('requestTrafficChart').getContext('2d');

        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, `${this.colors.primary}20`);
        gradient.addColorStop(1, `${this.colors.primary}05`);

        this.charts.traffic = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Requests',
                    data: [],
                    borderColor: this.colors.primary,
                    backgroundColor: gradient,
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: this.colors.primary,
                    pointHoverBorderColor: '#ffffff',
                    pointHoverBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: this.colors.primary,
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: false,
                        callbacks: {
                            title: (context) => {
                                return `Time: ${context[0].label}`;
                            },
                            label: (context) => {
                                return `Requests: ${context.parsed.y.toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: '#f3f4f6',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#6b7280',
                            font: { size: 11 },
                            maxTicksLimit: 8
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#f3f4f6',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#6b7280',
                            font: { size: 11 },
                            callback: (value) => value.toLocaleString()
                        }
                    }
                },
                animation: {
                    duration: 750,
                    easing: 'easeInOutQuart'
                }
            }
        });
    }

    // Initialize method distribution chart
    initializeMethodChart() {
        const ctx = document.getElementById('methodDistributionChart').getContext('2d');

        this.charts.methods = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [
                        this.colors.success,
                        this.colors.primary,
                        this.colors.warning,
                        this.colors.danger,
                        this.colors.purple
                    ],
                    borderWidth: 2,
                    borderColor: '#ffffff',
                    hoverBorderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '60%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            usePointStyle: true,
                            font: { size: 10 },
                            color: '#6b7280'
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        cornerRadius: 8,
                        callbacks: {
                            label: (context) => {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                return `${context.label}: ${context.parsed.toLocaleString()} (${percentage}%)`;
                            }
                        }
                    }
                },
                animation: {
                    animateRotate: true,
                    animateScale: true,
                    duration: 1000
                }
            }
        });
    }

    // Initialize status codes chart
    initializeStatusChart() {
        const ctx = document.getElementById('statusCodesChart').getContext('2d');

        this.charts.status = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Requests',
                    data: [],
                    backgroundColor: [
                        this.colors.success,
                        this.colors.info,
                        this.colors.warning,
                        this.colors.danger
                    ],
                    borderRadius: 4,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            color: '#6b7280',
                            font: { size: 10 }
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#f3f4f6',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#6b7280',
                            font: { size: 10 }
                        }
                    }
                },
                animation: {
                    duration: 800,
                    easing: 'easeOutBounce'
                }
            }
        });
    }

    // Initialize response time chart
    initializeResponseTimeChart() {
        const ctx = document.getElementById('responseTimeChart').getContext('2d');

        this.charts.responseTime = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Response Time',
                    data: [],
                    borderColor: this.colors.warning,
                    backgroundColor: `${this.colors.warning}20`,
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 2,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        cornerRadius: 8,
                        callbacks: {
                            label: (context) => `${context.parsed.y}ms`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            color: '#6b7280',
                            font: { size: 10 },
                            maxTicksLimit: 6
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#f3f4f6',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#6b7280',
                            font: { size: 10 },
                            callback: (value) => `${value}ms`
                        }
                    }
                }
            }
        });
    }

    // Initialize sparklines
    initializeSparklines() {
        const sparklineOptions = {
            type: 'line',
            width: '100%',
            height: '30px',
            lineColor: this.colors.primary,
            fillColor: `${this.colors.primary}20`,
            spotColor: false,
            minSpotColor: false,
            maxSpotColor: false,
            highlightSpotColor: this.colors.primary,
            highlightLineColor: this.colors.primary,
            lineWidth: 2,
            chartRangeMin: 0
        };

        // Initialize empty sparklines
        $('#requestsPerMinSparkline').sparkline([0], sparklineOptions);
        $('#durationSparkline').sparkline([0], { ...sparklineOptions, lineColor: this.colors.success, fillColor: `${this.colors.success}20` });
        $('#errorRateSparkline').sparkline([0], { ...sparklineOptions, lineColor: this.colors.danger, fillColor: `${this.colors.danger}20` });
        $('#totalRequestsSparkline').sparkline([0], { ...sparklineOptions, lineColor: this.colors.purple, fillColor: `${this.colors.purple}20` });
        $('#bandwidthSparkline').sparkline([0], { ...sparklineOptions, lineColor: this.colors.warning, fillColor: `${this.colors.warning}20` });
        $('#cpuSparkline').sparkline([0], { ...sparklineOptions, lineColor: this.colors.info, fillColor: `${this.colors.info}20` });
    }

    // Setup SignalR event handlers
    setupSignalRHandlers() {
        this.connection.on("ReceivedRecentRequests", (requests) => {
            this.updateRequestLogTable(requests);
        });

        this.connection.on("ReceivedRequestStatistics", (stats) => {
            this.updateMetrics(stats);
            this.updateCharts(stats);
        });

        this.connection.on("ReceivedHourlyRequestCounts", (hourlyData) => {
            this.updateTrafficChart(hourlyData);
        });

        this.connection.on("ReceivedTopUrls", (topUrls) => {
            this.updateTopUrlsTable(topUrls);
        });

        this.connection.on("ReceivedTopUserAgents", (userAgents) => {
            this.updateUserAgentsTable(userAgents);
        });

        this.connection.on("ReceivedTimeRangeStatistics", (stats) => {
            this.updateMetrics(stats);
            this.updateCharts(stats);
        });

        this.connection.on("ReceivedTimeRangeHourlyData", (hourlyData) => {
            this.updateTrafficChart(hourlyData);
        });
    }

    // Request initial data
    requestInitialData() {
        this.requestAllData();
    }

    // Request all data
    requestAllData() {
        this.connection.invoke("SendRequestLogs").catch(err => console.error(err));
        this.connection.invoke("SendRequestStatistics").catch(err => console.error(err));

        const endDate = new Date();
        const startDate = new Date();
        startDate.setHours(endDate.getHours() - 24);
        this.connection.invoke("RequestTimeRangeStatistics", startDate, endDate)
            .catch(err => console.error(err));

        this.updateLastUpdateTime();
    }

    // Update time range
    updateTimeRange(hours) {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setHours(endDate.getHours() - hours);

        this.connection.invoke("RequestTimeRangeStatistics", startDate, endDate)
            .catch(err => console.error(err));
    }

    // Update metrics cards
    updateMetrics(stats) {
        // Animate value changes
        this.animateValue('#requestsPerMin', Math.round(stats.totalRequests / 5));
        this.animateValue('#avgDuration', stats.averageDuration.toFixed(1));
        this.animateValue('#errorRate', stats.errorRate.toFixed(1));
        this.animateValue('#totalRequests', stats.totalRequests);

        // Update additional metrics with mock data for demo
        this.animateValue('#bandwidth', (Math.random() * 50 + 10).toFixed(1));
        this.animateValue('#cpuUsage', (Math.random() * 30 + 20).toFixed(1));

        // Update sparklines with sample data
        this.updateSparklines();
    }

    // Animate value changes
    animateValue(selector, newValue) {
        const element = $(selector);
        const currentValue = parseFloat(element.text()) || 0;

        $({ value: currentValue }).animate({ value: newValue }, {
            duration: 800,
            easing: 'swing',
            step: function () {
                const displayValue = typeof newValue === 'string' && newValue.includes('.')
                    ? this.value.toFixed(1)
                    : Math.round(this.value);
                element.html(displayValue + (element.find('.unit').length ? element.find('.unit')[0].outerHTML : ''));
            }
        });
    }

    // Update sparklines
    updateSparklines() {
        const generateData = (base, variance) => {
            return Array.from({ length: 20 }, () => base + (Math.random() - 0.5) * variance);
        };

        $('#requestsPerMinSparkline').sparkline(generateData(15, 10), {
            type: 'line', width: '100%', height: '30px', lineColor: this.colors.primary,
            fillColor: `${this.colors.primary}20`, lineWidth: 2
        });

        $('#durationSparkline').sparkline(generateData(120, 40), {
            type: 'line', width: '100%', height: '30px', lineColor: this.colors.success,
            fillColor: `${this.colors.success}20`, lineWidth: 2
        });

        $('#errorRateSparkline').sparkline(generateData(3, 2), {
            type: 'line', width: '100%', height: '30px', lineColor: this.colors.danger,
            fillColor: `${this.colors.danger}20`, lineWidth: 2
        });

        $('#totalRequestsSparkline').sparkline(generateData(2000, 500), {
            type: 'line', width: '100%', height: '30px', lineColor: this.colors.purple,
            fillColor: `${this.colors.purple}20`, lineWidth: 2
        });

        $('#bandwidthSparkline').sparkline(generateData(25, 15), {
            type: 'line', width: '100%', height: '30px', lineColor: this.colors.warning,
            fillColor: `${this.colors.warning}20`, lineWidth: 2
        });

        $('#cpuSparkline').sparkline(generateData(25, 10), {
            type: 'line', width: '100%', height: '30px', lineColor: this.colors.info,
            fillColor: `${this.colors.info}20`, lineWidth: 2
        });
    }

    // Update charts
    updateCharts(stats) {
        // Update method chart
        if (stats.trafficByMethod) {
            this.charts.methods.data.labels = stats.trafficByMethod.map(x => x.key);
            this.charts.methods.data.datasets[0].data = stats.trafficByMethod.map(x => x.value);
            this.charts.methods.update('active');

            const total = stats.trafficByMethod.reduce((sum, item) => sum + item.value, 0);
            $('#methodTotal').text(`Total: ${total.toLocaleString()}`);
        }

        // Update status chart
        if (stats.trafficByStatus) {
            this.charts.status.data.labels = stats.trafficByStatus.map(x => x.key);
            this.charts.status.data.datasets[0].data = stats.trafficByStatus.map(x => x.value);
            this.charts.status.update('active');

            const total = stats.trafficByStatus.reduce((sum, item) => sum + item.value, 0);
            $('#statusTotal').text(`Total: ${total.toLocaleString()}`);
        }

        // Update response time chart with sample data
        this.updateResponseTimeChart();
    }

    // Update traffic chart
    updateTrafficChart(hourlyData) {
        if (!hourlyData || hourlyData.length === 0) return;

        const labels = hourlyData.map(item =>
            new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
        const data = hourlyData.map(item => item.value);

        this.charts.traffic.data.labels = labels;
        this.charts.traffic.data.datasets[0].data = data;
        this.charts.traffic.update('active');
    }

    // Update response time chart with sample data
    updateResponseTimeChart() {
        const labels = Array.from({ length: 12 }, (_, i) => {
            const time = new Date();
            time.setMinutes(time.getMinutes() - (11 - i) * 5);
            return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        });

        const data = Array.from({ length: 12 }, () => Math.random() * 200 + 50);

        this.charts.responseTime.data.labels = labels;
        this.charts.responseTime.data.datasets[0].data = data;
        this.charts.responseTime.update('active');

        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        $('#responseAvg').text(`Avg: ${avg.toFixed(0)}ms`);
    }

    // Update request log table
    updateRequestLogTable(requests) {
        const $tbody = $('#tblRequests tbody');
        $tbody.empty();

        requests.forEach((request) => {
            const statusClass = this.getStatusClass(request.statusCode);
            const methodClass = this.getMethodClass(request.method);

            const row = $(`
                <tr class="request-row" data-status="${request.statusCode}" data-method="${request.method}">
                    <td>${new Date(request.timestampUtc).toLocaleTimeString()}</td>
                    <td><span class="method-badge ${methodClass}">${request.method}</span></td>
                    <td><span class="status-badge ${statusClass}">${request.statusCode}</span></td>
                    <td class="text-truncate" title="${request.url}">${request.url}</td>
                    <td>${request.durationMs}ms</td>
                    <td>${this.formatBytes(Math.random() * 10000)}</td>
                    <td>${request.clientIP}</td>
                    <td class="text-truncate" title="${request.userAgent}">${this.truncateUserAgent(request.userAgent)}</td>
                </tr>
            `);

            $tbody.append(row);
        });

        this.applyRequestFilters();
    }

    // Update top URLs table
    updateTopUrlsTable(topUrls) {
        const $tbody = $('#tblTopUrls tbody');
        $tbody.empty();

        topUrls.forEach((url) => {
            const errorRate = (Math.random() * 5).toFixed(1);
            const status = errorRate > 2 ? 'High' : errorRate > 1 ? 'Medium' : 'Low';
            const statusClass = errorRate > 2 ? 'status-error' : errorRate > 1 ? 'status-warning' : 'status-success';

            const row = $(`
                <tr>
                    <td class="text-truncate" title="${url.url}">${url.url}</td>
                    <td>${url.count.toLocaleString()}</td>
                    <td>${url.averageDuration.toFixed(1)}ms</td>
                    <td>${errorRate}%</td>
                    <td><span class="status-badge ${statusClass}">${status}</span></td>
                </tr>
            `);

            $tbody.append(row);
        });
    }

    // Update user agents table
    updateUserAgentsTable(userAgents) {
        const $tbody = $('#tblUserAgents tbody');
        $tbody.empty();

        userAgents.forEach((ua) => {
            const lastSeen = new Date(Date.now() - Math.random() * 3600000).toLocaleTimeString();
            const requests = Math.floor(ua.percentage * 100);

            const row = $(`
                <tr>
                    <td class="text-truncate" title="${ua.userAgent}">${this.parseBrowser(ua.userAgent)}</td>
                    <td>${requests.toLocaleString()}</td>
                    <td>${ua.percentage.toFixed(1)}%</td>
                    <td>${lastSeen}</td>
                </tr>
            `);

            $tbody.append(row);
        });
    }

    // Helper methods
    getStatusClass(statusCode) {
        if (statusCode >= 200 && statusCode < 300) return 'status-success';
        if (statusCode >= 300 && statusCode < 400) return 'status-info';
        if (statusCode >= 400 && statusCode < 500) return 'status-warning';
        if (statusCode >= 500) return 'status-error';
        return 'status-info';
    }

    getMethodClass(method) {
        switch (method) {
            case 'GET': return 'method-get';
            case 'POST': return 'method-post';
            case 'PUT': return 'method-put';
            case 'DELETE': return 'method-delete';
            default: return 'method-get';
        }
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    truncateUserAgent(userAgent) {
        const browserMatch = userAgent.match(/(Chrome|Firefox|Safari|Edge|Opera)\/[\d.]+/);
        return browserMatch ? browserMatch[0] : userAgent.substring(0, 30) + '...';
    }

    parseBrowser(userAgent) {
        if (userAgent.includes('Chrome')) return 'Chrome';
        if (userAgent.includes('Firefox')) return 'Firefox';
        if (userAgent.includes('Safari')) return 'Safari';
        if (userAgent.includes('Edge')) return 'Edge';
        if (userAgent.includes('Opera')) return 'Opera';
        return 'Unknown';
    }

    // Filter and sort functionality
    applyRequestFilters() {
        const statusFilter = $('#statusFilter').val();
        const methodFilter = $('#methodFilter').val();

        $('.request-row').each(function () {
            const status = $(this).data('status');
            const method = $(this).data('method');
            let show = true;

            if (statusFilter) {
                const statusRange = statusFilter.replace('xx', '');
                const statusCategory = Math.floor(status / 100) + 'xx';
                show = show && statusCategory === statusFilter;
            }

            if (methodFilter) {
                show = show && method === methodFilter;
            }

            $(this).toggle(show);
        });
    }

    sortTopUrls(sortBy) {
        const $tbody = $('#tblTopUrls tbody');
        const rows = $tbody.find('tr').toArray();

        rows.sort((a, b) => {
            let aVal, bVal;
            switch (sortBy) {
                case 'count':
                    aVal = parseInt($(a).find('td:nth-child(2)').text().replace(/,/g, ''));
                    bVal = parseInt($(b).find('td:nth-child(2)').text().replace(/,/g, ''));
                    break;
                case 'duration':
                    aVal = parseFloat($(a).find('td:nth-child(3)').text());
                    bVal = parseFloat($(b).find('td:nth-child(3)').text());
                    break;
                case 'errors':
                    aVal = parseFloat($(a).find('td:nth-child(4)').text());
                    bVal = parseFloat($(b).find('td:nth-child(4)').text());
                    break;
                default:
                    return 0;
            }
            return bVal - aVal;
        });

        $tbody.empty().append(rows);
    }

    switchClientView(view) {
        // This would switch between browsers and IP addresses view
        // Implementation depends on backend data structure
        console.log('Switching to view:', view);
    }

    // Auto-refresh functionality
    startAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }

        this.refreshInterval = setInterval(() => {
            if (this.autoRefresh) {
                this.requestAllData();
            }
        }, 30000); // Refresh every 30 seconds
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    updateLastUpdateTime() {
        const now = new Date();
        $('#lastUpdateTime').text(now.toLocaleTimeString());
        this.lastUpdateTime = now;
    }

    animateRefreshButton() {
        const $btn = $('#globalRefresh');
        $btn.addClass('fa-spin');
        setTimeout(() => $btn.removeClass('fa-spin'), 1000);
    }

    refreshPanel(panel) {
        // Add panel-specific refresh logic here
        const panelType = panel.find('h5').text();
        console.log('Refreshing panel:', panelType);

        // Animate refresh
        panel.find('.panel-refresh i').addClass('fa-spin');
        setTimeout(() => {
            panel.find('.panel-refresh i').removeClass('fa-spin');
        }, 1000);
    }

    expandChart(element) {
        // Chart expansion functionality
        const chartPanel = $(element).closest('.chart-panel');
        chartPanel.toggleClass('expanded');

        // Update chart size after expansion
        setTimeout(() => {
            Object.values(this.charts).forEach(chart => {
                if (chart) chart.resize();
            });
        }, 300);
    }
}

// Initialize dashboard when document is ready
$(document).ready(() => {
    window.dashboard = new DashboardController();
});

// Handle window resize
$(window).on('resize', () => {
    if (window.dashboard && window.dashboard.charts) {
        Object.values(window.dashboard.charts).forEach(chart => {
            if (chart) chart.resize();
        });
    }
});