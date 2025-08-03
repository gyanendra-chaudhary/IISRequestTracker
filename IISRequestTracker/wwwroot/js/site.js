// Layout Enhancement Controller
class LayoutController {
    constructor() {
        this.isFullscreen = false;
        this.lastScrollTop = 0;
        this.searchTimeout = null;

        this.initializeComponents();
        this.setupEventListeners();
        this.handleInitialLoad();
    }

    // Initialize all layout components
    initializeComponents() {
        this.initializeSearch();
        this.initializeNotifications();
        this.initializeBackToTop();
        this.initializeTooltips();
        this.initializeKeyboardShortcuts();
    }

    // Setup all event listeners
    setupEventListeners() {
        // Navigation events
        this.setupNavigationEvents();

        // Search events
        this.setupSearchEvents();

        // Scroll events
        this.setupScrollEvents();

        // Fullscreen events
        this.setupFullscreenEvents();

        // Notification events
        this.setupNotificationEvents();

        // Responsive events
        this.setupResponsiveEvents();
    }

    // Handle initial page load
    handleInitialLoad() {
        // Hide loading overlay after content loads
        setTimeout(() => {
            $('#loading-overlay').addClass('hidden');
        }, 1500);

        // Animate navigation items
        $('.navbar-nav .nav-item').each((index, item) => {
            setTimeout(() => {
                $(item).css('animation', 'fadeIn 0.6s ease forwards');
            }, index * 100);
        });

        // Update active navigation based on current page
        this.updateActiveNavigation();
    }

    // Initialize search functionality
    initializeSearch() {
        const searchInput = $('#globalSearch');
        const searchResults = $('<div class="search-results"></div>');
        searchInput.parent().append(searchResults);

        // Sample search data
        this.searchData = [
            { title: 'Dashboard Overview', url: '/Dashboard', type: 'page', icon: 'fas fa-chart-line' },
            { title: 'Request Logs', url: '/Dashboard#logs', type: 'section', icon: 'fas fa-list' },
            { title: 'Error Analysis', url: '/Dashboard#errors', type: 'section', icon: 'fas fa-exclamation-triangle' },
            { title: 'Performance Metrics', url: '/Dashboard#metrics', type: 'section', icon: 'fas fa-tachometer-alt' },
            { title: 'Export Data', url: '#', type: 'action', icon: 'fas fa-download' },
            { title: 'System Health', url: '/Dashboard#health', type: 'section', icon: 'fas fa-heartbeat' }
        ];
    }

    // Setup search events
    setupSearchEvents() {
        const searchInput = $('#globalSearch');
        const searchResults = $('.search-results');

        searchInput.on('input', (e) => {
            clearTimeout(this.searchTimeout);
            const query = e.target.value.toLowerCase();

            if (query.length < 2) {
                searchResults.removeClass('active');
                return;
            }

            this.searchTimeout = setTimeout(() => {
                this.performSearch(query);
            }, 300);
        });

        searchInput.on('focus', () => {
            if (searchInput.val().length >= 2) {
                searchResults.addClass('active');
            }
        });

        $(document).on('click', (e) => {
            if (!$(e.target).closest('.search-container').length) {
                searchResults.removeClass('active');
            }
        });

        // Keyboard navigation in search results
        searchInput.on('keydown', (e) => {
            const items = searchResults.find('.search-item');
            let currentIndex = items.index(items.filter('.highlighted'));

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    currentIndex = Math.min(currentIndex + 1, items.length - 1);
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    currentIndex = Math.max(currentIndex - 1, 0);
                    break;
                case 'Enter':
                    e.preventDefault();
                    const highlighted = items.filter('.highlighted');
                    if (highlighted.length) {
                        window.location.href = highlighted.data('url');
                    }
                    return;
                case 'Escape':
                    searchResults.removeClass('active');
                    searchInput.blur();
                    return;
            }

            items.removeClass('highlighted');
            if (currentIndex >= 0) {
                items.eq(currentIndex).addClass('highlighted');
            }
        });
    }

    // Perform search and display results
    performSearch(query) {
        const results = this.searchData.filter(item =>
            item.title.toLowerCase().includes(query) ||
            item.type.toLowerCase().includes(query)
        );

        const searchResults = $('.search-results');
        searchResults.empty();

        if (results.length === 0) {
            searchResults.html(`
                <div class="search-no-results">
                    <i class="fas fa-search"></i>
                    <span>No results found for "${query}"</span>
                </div>
            `);
        } else {
            results.forEach((result, index) => {
                const item = $(`
                    <div class="search-item ${index === 0 ? 'highlighted' : ''}" data-url="${result.url}">
                        <div class="search-icon">
                            <i class="${result.icon}"></i>
                        </div>
                        <div class="search-content">
                            <div class="search-title">${result.title}</div>
                            <div class="search-type">${result.type}</div>
                        </div>
                        <div class="search-arrow">
                            <i class="fas fa-arrow-right"></i>
                        </div>
                    </div>
                `);

                item.on('click', () => {
                    window.location.href = result.url;
                });

                searchResults.append(item);
            });
        }

        searchResults.addClass('active');
    }

    // Initialize notifications
    initializeNotifications() {
        this.notifications = [
            {
                id: 1,
                title: 'High Error Rate Detected',
                message: 'Error rate increased to 5.2% in the last 5 minutes',
                type: 'error',
                timestamp: new Date(Date.now() - 2 * 60000),
                read: false
            },
            {
                id: 2,
                title: 'Slow Response Time',
                message: 'Average response time is above 2 seconds',
                type: 'warning',
                timestamp: new Date(Date.now() - 5 * 60000),
                read: false
            },
            {
                id: 3,
                title: 'System Performance Normal',
                message: 'All systems are operating within normal parameters',
                type: 'success',
                timestamp: new Date(Date.now() - 10 * 60000),
                read: true
            }
        ];

        this.updateNotificationBadge();
    }

    // Setup notification events
    setupNotificationEvents() {
        $('.notification-item').on('click', function () {
            $(this).addClass('read');
        });

        // Auto-refresh notifications
        setInterval(() => {
            this.checkForNewNotifications();
        }, 30000);
    }

    // Update notification badge
    updateNotificationBadge() {
        const unreadCount = this.notifications.filter(n => !n.read).length;
        const badge = $('.notification-badge');

        if (unreadCount > 0) {
            badge.text(unreadCount).show();
        } else {
            badge.hide();
        }
    }

    // Check for new notifications
    checkForNewNotifications() {
        // Simulate new notification
        if (Math.random() < 0.1) { // 10% chance
            const newNotification = {
                id: Date.now(),
                title: 'New Alert',
                message: 'System status update available',
                type: 'info',
                timestamp: new Date(),
                read: false
            };

            this.notifications.unshift(newNotification);
            this.updateNotificationBadge();
            this.showToast('New notification received', 'info');
        }
    }

    // Setup navigation events
    setupNavigationEvents() {
        $('.nav-link').on('click', function (e) {
            // Add loading state
            $(this).addClass('loading');

            setTimeout(() => {
                $(this).removeClass('loading');
            }, 1000);
        });

        // Mobile menu enhancements
        $('.navbar-toggler').on('click', function () {
            $(this).toggleClass('active');
        });
    }

    // Setup scroll events
    setupScrollEvents() {
        let ticking = false;

        $(window).on('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    this.handleScroll();
                    ticking = false;
                });
                ticking = true;
            }
        });
    }

    // Handle scroll events
    handleScroll() {
        const scrollTop = $(window).scrollTop();
        const windowHeight = $(window).height();
        const documentHeight = $(document).height();

        // Back to top button
        if (scrollTop > 300) {
            $('.back-to-top').addClass('visible');
        } else {
            $('.back-to-top').removeClass('visible');
        }

        // Header shadow on scroll
        if (scrollTop > 0) {
            $('.main-header').addClass('scrolled');
        } else {
            $('.main-header').removeClass('scrolled');
        }

        // Auto-hide header on mobile scroll down
        if ($(window).width() <= 768) {
            if (scrollTop > this.lastScrollTop && scrollTop > 100) {
                $('.main-header').addClass('header-hidden');
            } else {
                $('.main-header').removeClass('header-hidden');
            }
        }

        this.lastScrollTop = scrollTop;
    }

    // Initialize back to top button
    initializeBackToTop() {
        $('#backToTop').on('click', () => {
            $('html, body').animate({
                scrollTop: 0
            }, 600, 'easeInOutCubic');
        });
    }

    // Setup fullscreen events
    setupFullscreenEvents() {
        $('#fullscreenToggle').on('click', () => {
            this.toggleFullscreen();
        });

        // Listen for fullscreen changes
        $(document).on('fullscreenchange webkitfullscreenchange mozfullscreenchange msfullscreenchange', () => {
            this.updateFullscreenButton();
        });
    }

    // Toggle fullscreen mode
    toggleFullscreen() {
        if (!this.isFullscreen) {
            const element = document.documentElement;
            if (element.requestFullscreen) {
                element.requestFullscreen();
            } else if (element.webkitRequestFullscreen) {
                element.webkitRequestFullscreen();
            } else if (element.mozRequestFullScreen) {
                element.mozRequestFullScreen();
            } else if (element.msRequestFullscreen) {
                element.msRequestFullscreen();
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.mozCancelFullScreen) {
                document.mozCancelFullScreen();
            } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
            }
        }
    }

    // Update fullscreen button
    updateFullscreenButton() {
        this.isFullscreen = !!(document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement);

        const button = $('#fullscreenToggle');
        const icon = button.find('i');

        if (this.isFullscreen) {
            icon.removeClass('fa-expand').addClass('fa-compress');
            button.find('span').text('Exit Fullscreen');
        } else {
            icon.removeClass('fa-compress').addClass('fa-expand');
            button.find('span').text('Fullscreen');
        }
    }

    // Initialize tooltips
    initializeTooltips() {
        $('[title]').each(function () {
            const title = $(this).attr('title');
            $(this).removeAttr('title').attr('data-tooltip', title);
        });
    }

    // Initialize keyboard shortcuts
    initializeKeyboardShortcuts() {
        $(document).on('keydown', (e) => {
            // Ctrl/Cmd + K for search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                $('#globalSearch').focus();
            }

            // Ctrl/Cmd + F for fullscreen
            if ((e.ctrlKey || e.metaKey) && e.key === 'f' && e.shiftKey) {
                e.preventDefault();
                this.toggleFullscreen();
            }

            // Escape to close modals/dropdowns
            if (e.key === 'Escape') {
                $('.dropdown-menu').removeClass('show');
                $('.search-results').removeClass('active');
            }
        });
    }

    // Setup responsive events
    setupResponsiveEvents() {
        let resizeTimeout;

        $(window).on('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                this.handleResize();
            }, 250);
        });
    }

    // Handle window resize
    handleResize() {
        const width = $(window).width();

        // Reset mobile menu state
        if (width > 991) {
            $('.navbar-collapse').removeClass('show');
            $('.navbar-toggler').removeClass('active');
            $('.main-header').removeClass('header-hidden');
        }

        // Adjust search results position
        this.adjustSearchResults();
    }

    // Adjust search results position
    adjustSearchResults() {
        const searchContainer = $('.search-container');
        const searchResults = $('.search-results');

        if (searchContainer.length && searchResults.length) {
            const containerOffset = searchContainer.offset();
            const containerWidth = searchContainer.outerWidth();

            searchResults.css({
                'top': searchContainer.outerHeight() + 8,
                'width': Math.max(containerWidth, 300)
            });
        }
    }

    // Update active navigation
    updateActiveNavigation() {
        const currentPath = window.location.pathname;
        $('.navbar-nav .nav-link').removeClass('active');

        $('.navbar-nav .nav-link').each(function () {
            const href = $(this).attr('href');
            if (href && currentPath.includes(href.split('?')[0])) {
                $(this).addClass('active');
            }
        });
    }

    // Show toast notification
    showToast(message, type = 'info', duration = 3000) {
        const toast = $(`
            <div class="toast-notification toast-${type}">
                <div class="toast-content">
                    <i class="fas fa-${this.getToastIcon(type)}"></i>
                    <span>${message}</span>
                </div>
                <button class="toast-close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `);

        $('body').append(toast);

        setTimeout(() => {
            toast.addClass('show');
        }, 100);

        const closeToast = () => {
            toast.removeClass('show');
            setTimeout(() => {
                toast.remove();
            }, 300);
        };

        toast.find('.toast-close').on('click', closeToast);

        if (duration > 0) {
            setTimeout(closeToast, duration);
        }
    }

    // Get toast icon based on type
    getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    // Export data functionality
    exportData(format = 'csv') {
        this.showToast('Preparing data export...', 'info');

        // Simulate export process
        setTimeout(() => {
            this.showToast(`Data exported successfully as ${format.toUpperCase()}`, 'success');
        }, 2000);
    }
}

// Initialize layout controller when document is ready
$(document).ready(() => {
    window.layoutController = new LayoutController();

    // Export data handler
    $('#exportData').on('click', () => {
        window.layoutController.exportData('csv');
    });
});

// Add custom CSS for search results and toast notifications
$('<style>').text(`
    .search-results {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background: white;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.15);
        border: 1px solid #e5e7eb;
        z-index: 1000;
        opacity: 0;
        visibility: hidden;
        transform: translateY(-10px);
        transition: all 0.3s ease;
        max-height: 400px;
        overflow-y: auto;
    }

    .search-results.active {
        opacity: 1;
        visibility: visible;
        transform: translateY(0);
    }

    .search-item {
        display: flex;
        align-items: center;
        padding: 12px 16px;
        cursor: pointer;
        transition: all 0.2s ease;
        border-bottom: 1px solid #f3f4f6;
    }

    .search-item:last-child {
        border-bottom: none;
    }

    .search-item:hover,
    .search-item.highlighted {
        background: #f8fafc;
        transform: translateX(4px);
    }

    .search-icon {
        width: 32px;
        height: 32px;
        border-radius: 6px;
        background: #667eea;
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 12px;
        font-size: 14px;
    }

    .search-content {
        flex: 1;
    }

    .search-title {
        font-weight: 500;
        color: #1f2937;
        font-size: 13px;
        margin-bottom: 2px;
    }

    .search-type {
        font-size: 11px;
        color: #6b7280;
        text-transform: capitalize;
    }

    .search-arrow {
        color: #9ca3af;
        font-size: 12px;
        transition: all 0.2s ease;
    }

    .search-item:hover .search-arrow {
        color: #667eea;
        transform: translateX(2px);
    }

    .search-no-results {
        padding: 24px;
        text-align: center;
        color: #6b7280;
        font-size: 13px;
    }

    .search-no-results i {
        font-size: 24px;
        margin-bottom: 8px;
        display: block;
        opacity: 0.5;
    }

    .toast-notification {
        position: fixed;
        top: 24px;
        right: 24px;
        background: white;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.15);
        border-left: 4px solid #667eea;
        padding: 16px;
        min-width: 300px;
        z-index: 10000;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
    }

    .toast-notification.show {
        opacity: 1;
        transform: translateX(0);
    }

    .toast-notification.toast-success {
        border-left-color: #10b981;
    }

    .toast-notification.toast-error {
        border-left-color: #ef4444;
    }

    .toast-notification.toast-warning {
        border-left-color: #f59e0b;
    }

    .toast-content {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .toast-content i {
        font-size: 16px;
        color: #667eea;
    }

    .toast-success .toast-content i {
        color: #10b981;
    }

    .toast-error .toast-content i {
        color: #ef4444;
    }

    .toast-warning .toast-content i {
        color: #f59e0b;
    }

    .toast-close {
        position: absolute;
        top: 8px;
        right: 8px;
        background: none;
        border: none;
        color: #9ca3af;
        cursor: pointer;
        padding: 4px;
        border-radius: 4px;
        transition: all 0.2s ease;
    }

    .toast-close:hover {
        background: #f3f4f6;
        color: #6b7280;
    }

    .main-header.scrolled {
        box-shadow: 0 4px 20px rgba(0,0,0,0.1);
    }

    .main-header.header-hidden {
        transform: translateY(-100%);
        transition: transform 0.3s ease;
    }

    .nav-link.loading::after {
        content: '';
        width: 12px;
        height: 12px;
        border: 2px solid rgba(255,255,255,0.3);
        border-top: 2px solid white;
        border-radius: 50%;
        display: inline-block;
        margin-left: 8px;
        animation: spin 1s linear infinite;
    }
`).appendTo('head');