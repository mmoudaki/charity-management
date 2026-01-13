// ===== التهيئة الرئيسية للتطبيق =====
class DonationSystemApp {
    constructor() {
        this.currentUser = null;
        this.token = null;
        this.apiBaseUrl = window.location.hostname === 'localhost' 
            ? 'http://localhost:3000/api' 
            : '/api';
        this.currentPage = 'dashboard';
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.checkAuth();
        this.setupDateLocale();
        this.setupNotifications();
    }

    setupEventListeners() {
        // منع السلوك الافتراضي للنماذج
        document.getElementById('login-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.login();
        });

        // إغلاق القوائم عند النقر خارجها
        document.addEventListener('click', (e) => {
            this.closeAllDropdowns(e);
        });

        // التعامل مع إعادة تحجيم النافذة
        window.addEventListener('resize', () => {
            this.handleResize();
        });

        // إضافة مستمع لأحداث لوحة المفاتيح
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });

        // إضافة مستمع لأحداث الانترنت
        window.addEventListener('online', () => {
            this.showToast('تم استعادة الاتصال بالإنترنت', 'success');
            this.updateConnectionStatus(true);
        });

        window.addEventListener('offline', () => {
            this.showToast('فقد الاتصال بالإنترنت', 'warning');
            this.updateConnectionStatus(false);
        });
    }

    async checkAuth() {
        this.token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');

        if (this.token && userData) {
            try {
                this.currentUser = JSON.parse(userData);
                await this.verifyToken();
                this.showApp();
            } catch (error) {
                this.logout();
            }
        } else {
            this.showLogin();
        }
    }

    async verifyToken() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/verify`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (!response.ok) {
                throw new Error('Token verification failed');
            }

            return true;
        } catch (error) {
            throw error;
        }
    }

    async login() {
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('remember-me').checked;

        if (!email || !password) {
            this.showToast('الرجاء إدخال البريد الإلكتروني وكلمة المرور', 'warning');
            return;
        }

        this.showLoader('جاري تسجيل الدخول...');

        try {
            const response = await fetch(`${this.apiBaseUrl}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'فشل تسجيل الدخول');
            }

            this.token = data.token;
            this.currentUser = data.admin;

            // حفظ البيانات
            if (rememberMe) {
                localStorage.setItem('token', this.token);
                localStorage.setItem('user', JSON.stringify(this.currentUser));
            } else {
                sessionStorage.setItem('token', this.token);
                sessionStorage.setItem('user', JSON.stringify(this.currentUser));
            }

            this.showApp();
            this.showToast('تم تسجيل الدخول بنجاح', 'success');

        } catch (error) {
            this.showToast(error.message, 'error');
[O        } finally {
            this.hideLoader();
        }
    }

    logout() {
        if (confirm('هل تريد تسجيل الخروج؟')) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            sessionStorage.removeItem('token');
            sessionStorage.removeItem('user');
            
            this.token = null;
            this.currentUser = null;
            
            this.showLogin();
            this.showToast('تم تسجيل الخروج بنجاح', 'info');
        }
    }

    showLogin() {
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('app-container').style.display = 'none';
        document.getElementById('login-screen').style.display = 'flex';
    }

    showApp() {
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('app-container').style.display = 'flex';

        this.updateUserInfo();
        this.showPage('dashboard');
        this.updateCurrentDate();
        this.loadInitialData();
    }

    updateUserInfo() {
        if (this.currentUser) {
            document.getElementById('user-name').textContent = this.currentUser.full_name;
            document.getElementById('user-full-name').textContent = this.currentUser.full_name;
            document.getElementById('user-email').textContent = this.currentUser.email;
            document.getElementById('user-role').textContent = 
                this.currentUser.role === 'super_admin' ? 'مدير عام' : 'مدير';
        }
    }

    updateCurrentDate() {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        const dateString = now.toLocaleDateString('ar-MA', options);
        document.getElementById('current-date').textContent = dateString;
    }

    async showPage(pageName) {
        // تحديث حالة القائمة
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`.menu-item[onclick*="${pageName}"]`)?.classList.add('active');

        // تحديث العنوان
        this.updatePageTitle(pageName);

        // إغلاق القائمة الجانبية على الجوال
        if (window.innerWidth < 769) {
            this.toggleSidebar();
        }

        // تحميل المحتوى
        await this.loadPageContent(pageName);
    }

    updatePageTitle(pageName) {
        const titles = {
            'dashboard': 'لوحة التحكم',
            'donors': 'المتبرعين',
            'donations': 'التبرعات',
            'patients': 'المحتاجين',
            'admins': 'المديرين',
            'reports': 'التقارير',
            'suggestions': 'اقتراحات الحالات',
            'settings': 'الإعدادات'
        };

        const title = titles[pageName] || 'نظام التبرعات';
        document.getElementById('page-title').textContent = title;
        document.title = `${title} - نظام التبرعات المغربي`;

        // تحديث شريط التنقل
        this.updateBreadcrumb(pageName);
    }

    updateBreadcrumb(pageName) {
        const breadcrumbMap = {
            'dashboard': ['لوحة التحكم'],
            'donors': ['المتبرعين'],
            'donations': ['التبرعات'],
            'patients': ['المحتاجين'],
            'admins': ['المديرين'],
            'reports': ['التقارير'],
            'suggestions': ['اقتراحات الحالات'],
            'add-suggestion': ['اقتراحات الحالات', 'اقتراح جديد'],
            'settings': ['الإعدادات']
        };

        const items = breadcrumbMap[pageName] || ['الرئيسية'];
        const breadcrumb = document.getElementById('breadcrumb');
        
        let html = '<a href="#" onclick="app.showPage(\'dashboard\')">الرئيسية</a>';
        
        items.forEach((item, index) => {
            html += `<i class="fas fa-chevron-left"></i>`;
            if (index === items.length - 1) {
                html += `<span>${item}</span>`;
            } else {
                html += `<a href="#">${item}</a>`;
            }
        });

        breadcrumb.innerHTML = html;
    }

    async loadPageContent(pageName) {
        const contentArea = document.getElementById('content-area');
        contentArea.innerHTML = '<div class="loading-content">جاري التحميل...</div>';

        try {
            let html = '';
            let script = '';

            switch (pageName) {
                case 'dashboard':
                    html = await this.loadDashboardHTML();
                    script = 'loadDashboard();';
                    break;
                case 'donors':
                    html = await this.loadDonorsHTML();
                    script = 'loadDonors();';
                    break;
                case 'donations':
                    html = await this.loadDonationsHTML();
                    script = 'loadDonations();';
                    break;
                case 'patients':
                    html = await this.loadPatientsHTML();
                    script = 'loadPatients();';
                    break;
                case 'reports':
                    html = await this.loadReportsHTML();
                    script = 'loadReports();';
                    break;
                case 'suggestions':
                    html = await this.loadSuggestionsHTML();
                    script = 'loadSuggestions();';
                    break;
                case 'add-suggestion':
                    html = await this.loadAddSuggestionHTML();
                    script = 'setupSuggestionForm();';
                    break;
                default:
                    html = '<div class="alert alert-info"><h3>قيد التطوير</h3><p>هذه الصفحة قيد التطوير حالياً.</p></div>';
            }

            contentArea.innerHTML = html;
            
            if (script) {
                setTimeout(() => {
                    try {
                        eval(script);
                    } catch (error) {
                        console.error('Error executing page script:', error);
                    }
                }, 100);
            }

        } catch (error) {
            contentArea.innerHTML = `
                <div class="alert alert-danger">
                    <h3>خطأ في تحميل المحتوى</h3>
                    <p>${error.message}</p>
                    <button class="btn btn-primary" onclick="app.loadPageContent('${pageName}')">إعادة المحاولة</button>
                </div>
            `;
        }
    }

    async loadInitialData() {
        try {
            // تحميل الإحصائيات الأساسية
            const stats = await this.fetchData('/dashboard/stats');
            this.updateStatsBadges(stats);

            // تحميل الإشعارات
            await this.loadNotifications();

            // تحديث حالة الاتصال
            this.updateConnectionStatus(navigator.onLine);

        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    updateStatsBadges(stats) {
        if (stats && stats.stats) {
            document.getElementById('donors-badge').textContent = stats.stats.donors || 0;
            document.getElementById('patients-badge').textContent = stats.stats.patients || 0;
            document.getElementById('admins-badge').textContent = stats.stats.admins || 0;
            document.getElementById('donations-badge').textContent = 
                Math.floor((stats.stats.totalDonations || 0) / 1000) + 'k';
        }
    }

    // ===== دوال HTTP =====
    async fetchData(endpoint, options = {}) {
        const url = `${this.apiBaseUrl}${endpoint}`;
        
        const defaultOptions = {
            headers: {
                'Authorization': `Bearer ${this.token}`,
                'Content-Type': 'application/json'
            }
        };

        const finalOptions = { ...defaultOptions, ...options };

        try {
            const response = await fetch(url, finalOptions);
            
            if (response.status === 401) {
                this.logout();
                throw new Error('انتهت جلسة العمل. يرجى تسجيل الدخول مرة أخرى.');
            }

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `خطأ ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Fetch error:', error);
            throw error;
        }
    }

    async postData(endpoint, data) {
        return this.fetchData(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async putData(endpoint, data) {
        return this.fetchData(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async deleteData(endpoint) {
        return this.fetchData(endpoint, {
            method: 'DELETE'
        });
    }

    // ===== دوال المساعدة =====
    showLoader(message = 'جاري التحميل...') {
        const loader = document.getElementById('loader-overlay');
        const messageElement = document.getElementById('loader-message');
        
        messageElement.textContent = message;
        loader.classList.add('show');
    }

    hideLoader() {
        const loader = document.getElementById('loader-overlay');
        loader.classList.remove('show');
    }

    showToast(message, type = 'info') {
        const toastrOptions = {
            closeButton: true,
            progressBar: true,
            positionClass: 'toast-top-left',
            timeOut: 5000,
            extendedTimeOut: 1000,
            showMethod: 'slideDown',
            hideMethod: 'slideUp',
            showDuration: 300,
            hideDuration: 300
        };

        switch (type) {
            case 'success':
                toastr.success(message, 'نجاح', toastrOptions);
                break;
            case 'error':
                toastr.error(message, 'خطأ', toastrOptions);
                break;
            case 'warning':
                toastr.warning(message, 'تحذير', toastrOptions);
                break;
            default:
                toastr.info(message, 'معلومة', toastrOptions);
        }
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('main-content');
        
        sidebar.classList.toggle('show');
        mainContent.classList.toggle('expanded');
    }

    toggleUserMenu() {
        const dropdown = document.getElementById('user-dropdown');
        dropdown.classList.toggle('show');
    }

    toggleNotifications() {
        const dropdown = document.getElementById('notification-dropdown');
        dropdown.classList.toggle('show');
    }

    closeAllDropdowns(event) {
        const userDropdown = document.getElementById('user-dropdown');
        const notificationDropdown = document.getElementById('notification-dropdown');
        
        if (!event.target.closest('.user-menu')) {
            userDropdown.classList.remove('show');
        }
        
        if (!event.target.closest('.notifications')) {
            notificationDropdown.classList.remove('show');
        }
    }

    handleResize() {
        const sidebar = document.getElementById('sidebar');
        if (window.innerWidth >= 769) {
            sidebar.classList.remove('show');
        }
    }

    handleKeyboardShortcuts(e) {
        // Ctrl + D للوحة التحكم
        if (e.ctrlKey && e.key === 'd') {
            e.preventDefault();
            this.showPage('dashboard');
        }
        
        // Ctrl + N لإضافة جديد
        if (e.ctrlKey && e.key === 'n') {
            e.preventDefault();
            this.showAddDonationModal();
        }
        
        // Escape لإغلاق القوائم
        if (e.key === 'Escape') {
            this.closeAllDropdowns({ target: null });
        }
    }

    updateConnectionStatus(isOnline) {
        const statusIndicator = document.querySelector('.status-indicator');
        const statusText = document.querySelector('.system-status span');
        
        if (isOnline) {
            statusIndicator.className = 'status-indicator online';
            statusText.textContent = 'النظام متصل';
        } else {
            statusIndicator.className = 'status-indicator offline';
            statusText.textContent = 'النظام غير متصل';
        }
    }

    setupDateLocale() {
        moment.locale('ar');
    }

    setupNotifications() {
        toastr.options = {
            closeButton: true,
            progressBar: true,
            positionClass: 'toast-top-left',
            timeOut: 5000,
            extendedTimeOut: 1000
        };
    }

    async loadNotifications() {
        try {
            // هذا مثال - يجب تعديله حسب هيكل API الخاص بك
            const notifications = [
                { id: 1, title: 'تبرع جديد', message: 'تم استلام تبرع جديد من أحمد المرابط', time: 'قبل 5 دقائق', read: false },
                { id: 2, title: 'حالة عاجلة', message: 'تمت إضافة حالة عاجلة جديدة', time: 'قبل ساعة', read: true },
                { id: 3, title: 'تذكير', message: 'هناك 5 تبرعات متأخرة', time: 'قبل يوم', read: false }
            ];

            this.updateNotificationUI(notifications);
        } catch (error) {
            console.error('Error loading notifications:', error);
        }
    }

    updateNotificationUI(notifications) {
        const unreadCount = notifications.filter(n => !n.read).length;
        const notificationList = document.getElementById('notification-list');
        
        document.getElementById('notification-count').textContent = unreadCount;
        
        if (notifications.length === 0) {
            notificationList.innerHTML = '<div class="notification-empty">لا توجد إشعارات</div>';
            return;
        }

        let html = '';
        notifications.forEach(notification => {
            html += `
                <div class="notification-item ${notification.read ? '' : 'unread'}">
                    <div class="notification-title">${notification.title}</div>
                    <div class="notification-message">${notification.message}</div>
                    <div class="notification-time">${notification.time}</div>
                </div>
            `;
        });
        
        notificationList.innerHTML = html;
    }

    markAllNotificationsAsRead() {
        // هذا مثال - يجب تعديله حسب منطق تطبيقك
        document.querySelectorAll('.notification-item').forEach(item => {
            item.classList.remove('unread');
        });
        document.getElementById('notification-count').textContent = '0';
        this.showToast('تم تحديد جميع الإشعارات كمقروءة', 'success');
    }

    // ===== دوال تحميل HTML للصفحات =====
    async loadDashboardHTML() {
        return `
            <div class="dashboard-container">
                <div class="stats-grid" id="stats-grid">
                    <!-- سيتم تعبئتها بالبيانات -->
                </div>
                
                <div class="row">
                    <div class="col-md-8">
                        <div class="card">
                            <div class="card-header">
                                <h3 class="card-title">التبرعات الشهرية</h3>
                                <select id="month-filter" class="form-control" style="width: auto;">
                                    <option value="6">آخر 6 أشهر</option>
                                    <option value="12">آخر سنة</option>
                                    <option value="24">آخر سنتين</option>
                                </select>
                            </div>
                            <div class="card-body">
                                <div class="chart-container">
                                    <canvas id="monthly-chart"></canvas>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-md-4">
                        <div class="card">
                            <div class="card-header">
                                <h3 class="card-title">الحالات العاجلة</h3>
                                <button class="btn btn-primary btn-sm" onclick="app.showPage('patients')">
                                    <i class="fas fa-plus"></i>
                                </button>
                            </div>
                            <div class="card-body">
                                <div id="urgent-cases"></div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="row">
                    <div class="col-md-6">
                        <div class="card">
                            <div class="card-header">
                                <h3 class="card-title">التبرعات المتأخرة</h3>
                                <button class="btn btn-sm" onclick="app.showAllOverdue()">عرض الكل</button>
                            </div>
                            <div class="card-body">
                                <div id="overdue-list"></div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-md-6">
                        <div class="card">
                            <div class="card-header">
                                <h3 class="card-title">آخر التبرعات</h3>
                                <button class="btn btn-sm" onclick="app.showPage('donations')">عرض الكل</button>
                            </div>
                            <div class="card-body">
[I                                <div id="recent-donations"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async loadDonorsHTML() {
        return `
            <div class="donors-container">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">إدارة المتبرعين</h3>
                        <div class="card-actions">
                            <button class="btn btn-primary" onclick="app.showAddDonorModal()">
                                <i class="fas fa-plus"></i> إضافة متبرع
                            </button>
                        </div>
                    </div>
                    <div class="card-body">
                        <div class="filters mb-4">
                            <div class="row">
                                <div class="col-md-3">
                                    <input type="text" id="search-donor" class="form-control" placeholder="بحث عن متبرع...">
                                </div>
                                <div class="col-md-2">
                                    <select id="filter-city" class="form-control">
                                        <option value="">جميع المدن</option>
                                        <option value="الدار البيضاء">الدار البيضاء</option>
                                        <option value="الرباط">الرباط</option>
                                        <option value="فاس">فاس</option>
                                        <option value="مراكش">مراكش</option>
                                    </select>
                                </div>
                                <div class="col-md-2">
                                    <select id="filter-status" class="form-control">
                                        <option value="">جميع الحالات</option>
                                        <option value="active">نشط</option>
                                        <option value="inactive">غير نشط</option>
                                    </select>
                                </div>
                                <div class="col-md-2">
                                    <select id="filter-donation-status" class="form-control">
                                        <option value="">حالة التبرع</option>
                                        <option value="active">نشط</option>
                                        <option value="paused">متوقف</option>
                                    </select>
                                </div>
                                <div class="col-md-3">
                                    <button class="btn btn-primary btn-block" onclick="loadDonors()">
                                        <i class="fas fa-search"></i> بحث
                                    </button>
                                </div>
                            </div>
                        </div>
                        
                        <div class="table-responsive">
                            <table class="table" id="donors-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>الاسم</th>
                                        <th>البريد</th>
                                        <th>الهاتف</th>
                                        <th>المدينة</th>
                                        <th>التبرع الشهري</th>
                                        <th>إجمالي التبرعات</th>
                                        <th>الحالة</th>
                                        <th>الإجراءات</th>
                                    </tr>
                                </thead>
                                <tbody id="donors-table-body">
                                    <!-- سيتم تعبئتها بالبيانات -->
                                </tbody>
                            </table>
                        </div>
                        
                        <div class="pagination-container mt-4">
                            <nav aria-label="التنقل بين الصفحات">
                                <ul class="pagination justify-content-center" id="donors-pagination">
                                    <!-- سيتم تعبئتها بالبيانات -->
                                </ul>
                            </nav>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // يمكن إضافة دوال تحميل HTML للصفحات الأخرى بنفس الطريقة

    showAddDonationModal() {
        // تنفيذ إضافة تبرع جديد
        this.showToast('فتح نموذج إضافة تبرع', 'info');
    }

    showAllOverdue() {
        this.showPage('donations');
        // يمكن إضافة فلترة إضافية لعرض التبرعات المتأخرة فقط
    }

    refreshPage() {
        const currentPage = this.currentPage;
        this.loadPageContent(currentPage);
        this.showToast('تم تحديث البيانات', 'success');
    }
}

// ===== تهيئة التطبيق =====
let app;

document.addEventListener('DOMContentLoaded', () => {
    app = new DonationSystemApp();
});

// ===== دوال عامة للوصول من HTML =====
function toggleSidebar() {
    app?.toggleSidebar();
}

function toggleUserMenu() {
    app?.toggleUserMenu();
}

function toggleNotifications() {
    app?.toggleNotifications();
}

function togglePasswordVisibility() {
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.querySelector('.toggle-password i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.className = 'fas fa-eye-slash';
    } else {
        passwordInput.type = 'password';
        toggleBtn.className = 'fas fa-eye';
    }
}

function logout() {
    app?.logout();
}

function showPage(pageName) {
    app?.showPage(pageName);
}

function processMonthlyDonations() {
    app?.processMonthlyDonations();
}

function refreshPage() {
    app?.refreshPage();
}

function showForgotPassword() {
    app?.showToast('سيتم إضافة هذه الميزة قريباً', 'info');
}

function showProfile() {
    app?.showToast('فتح الملف الشخصي', 'info');
}

function showSettings() {
    app?.showPage('settings');
}

function showHelp() {
    app?.showToast('فتح صفحة المساعدة', 'info');
}

function showContact() {
    app?.showToast('فتح صفحة اتصل بنا', 'info');
}

function showAbout() {
    app?.showToast('فتح صفحة حول النظام', 'info');
}

function toggleFAB() {
    const fabMenu = document.querySelector('.fab-menu');
    fabMenu?.classList.toggle('show');
}

// ===== تهيئة التطبيق =====
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new DonationSystemApp();
});
