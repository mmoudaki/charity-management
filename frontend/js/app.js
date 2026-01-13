/**
 * نظام إدارة التبرعات المغربي - التطبيق الرئيسي
 * @author نظام التبرعات المغربي
 * @version 1.0.0
 */

// حالة التطبيق
const AppState = {
    token: localStorage.getItem('token') || null,
    admin: JSON.parse(localStorage.getItem('admin')) || null,
    currentPage: 'dashboard',
    isLoading: false,
    notifications: []
};

// تهيئة التطبيق
document.addEventListener('DOMContentLoaded', function() {
    initApp();
});

/**
 * تهيئة التطبيق
 */
async function initApp() {
    // التحقق من تسجيل الدخول
    if (!AppState.token || !AppState.admin) {
        window.location.href = 'login.html';
        return;
    }
    
    // عرض معلومات المستخدم
    updateUserInfo();
    
    // إعداد مستمعي الأحداث
    setupEventListeners();
    
    // تحميل الصفحة الحالية
    loadCurrentPage();
    
    // تحميل البيانات الأولية
    loadInitialData();
    
    // إعداد النوافذ المنبثقة
    setupModals();
    
    // إعداد الأزرار العائمة
    setupFAB();
}

/**
 * تحديث معلومات المستخدم في الواجهة
 */
function updateUserInfo() {
    const userNameEl = document.getElementById('userName');
    const userRoleEl = document.getElementById('userRole');
    
    if (userNameEl && AppState.admin) {
        userNameEl.textContent = AppState.admin.full_name || 'المستخدم';
    }
    
    if (userRoleEl && AppState.admin) {
        const roleMap = {
            'super_admin': 'مدير عام',
            'admin': 'مدير'
        };
        userRoleEl.textContent = roleMap[AppState.admin.role] || 'مدير';
    }
}

/**
 * إعداد مستمعي الأحداث
 */
function setupEventListeners() {
    // التنقل بين الصفحات
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const pageId = this.getAttribute('href').substring(1);
            switchPage(pageId);
        });
    });
    
    // زر تسجيل الخروج
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    // زر القائمة المتنقلة
    const mobileToggle = document.getElementById('mobileToggle');
    if (mobileToggle) {
        mobileToggle.addEventListener('click', toggleMobileMenu);
    }
    
    // إغلاق القائمة عند النقر خارجها
    document.addEventListener('click', function(e) {
        const navMenu = document.getElementById('navMenu');
        const mobileToggle = document.getElementById('mobileToggle');
        
        if (navMenu && mobileToggle && 
            !navMenu.contains(e.target) && 
            !mobileToggle.contains(e.target) &&
            navMenu.classList.contains('active')) {
            navMenu.classList.remove('active');
        }
    });
    
    // البحث الفوري
    setupSearchListeners();
    
    // الفلاتر
    setupFilterListeners();
}

/**
 * إعداد مستمعي البحث
 */
function setupSearchListeners() {
    // بحث المتبرعين
    const donorSearch = document.getElementById('donorSearch');
    if (donorSearch) {
        let searchTimeout;
        donorSearch.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (window.loadDonors) {
                    window.loadDonors(1, this.value);
                }
            }, 500);
        });
    }
    
    // بحث التبرعات
    const donationSearch = document.getElementById('donationSearch');
    if (donationSearch) {
        let searchTimeout;
        donationSearch.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (window.loadDonations) {
                    window.loadDonations(1, this.value);
                }
            }, 500);
        });
    }
    
    // بحث المحتاجين
    const patientSearch = document.getElementById('patientSearch');
    if (patientSearch) {
        let searchTimeout;
        patientSearch.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (window.loadPatients) {
                    window.loadPatients(1, this.value);
                }
            }, 500);
        });
    }
}

/**
 * إعداد مستمعي الفلاتر
 */
function setupFilterListeners() {
    // فلاتر المتبرعين
    const filterDonorsBtn = document.getElementById('filterDonorsBtn');
    if (filterDonorsBtn) {
        filterDonorsBtn.addEventListener('click', function() {
            const filters = document.getElementById('donorFilters');
            filters.style.display = filters.style.display === 'none' ? 'block' : 'none';
        });
    }
    
    const applyDonorFilters = document.getElementById('applyDonorFilters');
    if (applyDonorFilters) {
        applyDonorFilters.addEventListener('click', function() {
            const city = document.getElementById('filterCity').value;
            const type = document.getElementById('filterDonorType').value;
            const status = document.getElementById('filterDonorStatus').value;
            
            if (window.loadDonors) {
                window.loadDonors(1, '', { city, donor_type: type, status });
            }
        });
    }
    
    const resetDonorFilters = document.getElementById('resetDonorFilters');
    if (resetDonorFilters) {
        resetDonorFilters.addEventListener('click', function() {
            document.getElementById('filterCity').value = '';
            document.getElementById('filterDonorType').value = '';
            document.getElementById('filterDonorStatus').value = '';
            
            if (window.loadDonors) {
                window.loadDonors(1);
            }
        });
    }
    
    // فلاتر التبرعات
    const applyDateFilters = document.getElementById('applyDateFilters');
    if (applyDateFilters) {
        applyDateFilters.addEventListener('click', function() {
            const startDate = document.getElementById('startDate').value;
            const endDate = document.getElementById('endDate').value;
            const type = document.getElementById('filterDonationType').value;
            const status = document.getElementById('filterDonationStatus').value;
            
            if (window.loadDonations) {
                window.loadDonations(1, '', { startDate, endDate, donation_type: type, status });
            }
        });
    }
    
    const resetDateFilters = document.getElementById('resetDateFilters');
    if (resetDateFilters) {
        resetDateFilters.addEventListener('click', function() {
            document.getElementById('startDate').value = '';
            document.getElementById('endDate').value = '';
            document.getElementById('filterDonationType').value = '';
            document.getElementById('filterDonationStatus').value = '';
            
            if (window.loadDonations) {
                window.loadDonations(1);
            }
        });
    }
    
    // فلاتر المحتاجين
    const applyPatientFilters = document.getElementById('applyPatientFilters');
    if (applyPatientFilters) {
        applyPatientFilters.addEventListener('click', function() {
            const city = document.getElementById('filterPatientCity').value;
            const priority = document.getElementById('filterPriority').value;
            const status = document.getElementById('filterPatientStatus').value;
            
            if (window.loadPatients) {
                window.loadPatients(1, '', { city, priority_level: priority, status });
            }
        });
    }
    
    const resetPatientFilters = document.getElementById('resetPatientFilters');
    if (resetPatientFilters) {
        resetPatientFilters.addEventListener('click', function() {
            document.getElementById('filterPatientCity').value = '';
            document.getElementById('filterPriority').value = '';
            document.getElementById('filterPatientStatus').value = '';
            
            if (window.loadPatients) {
                window.loadPatients(1);
            }
        });
    }
}

/**
 * تحميل الصفحة الحالية
 */
function loadCurrentPage() {
    const pages = document.querySelectorAll('.page');
    const navLinks = document.querySelectorAll('.nav-link');
    
    // إخفاء جميع الصفحات
    pages.forEach(page => page.classList.remove('active'));
    
    // إزالة النشاط من جميع الروابط
    navLinks.forEach(link => link.classList.remove('active'));
    
    // إظهار الصفحة الحالية
    const currentPage = document.getElementById(AppState.currentPage);
    if (currentPage) {
        currentPage.classList.add('active');
    }
    
    // تفعيل الرابط الحالي
    const currentLink = document.querySelector(`.nav-link[href="#${AppState.currentPage}"]`);
    if (currentLink) {
        currentLink.classList.add('active');
    }
    
    // تحميل بيانات الصفحة
    loadPageData(AppState.currentPage);
}

/**
 * تحميل بيانات الصفحة
 */
function loadPageData(pageId) {
    switch (pageId) {
        case 'dashboard':
            if (window.loadDashboardData) {
                window.loadDashboardData();
            }
            break;
        case 'donors':
            if (window.loadDonors) {
                window.loadDonors();
            }
            break;
        case 'donations':
            if (window.loadDonations) {
                window.loadDonations();
            }
            break;
        case 'patients':
            if (window.loadPatients) {
                window.loadPatients();
            }
            break;
        case 'suggestions':
            if (window.loadSuggestions) {
                window.loadSuggestions();
            }
            break;
        case 'reports':
            if (window.loadReports) {
                window.loadReports();
            }
            break;
        case 'admins':
            if (window.loadAdmins) {
                window.loadAdmins();
            }
            break;
    }
}

/**
 * تحميل البيانات الأولية
 */
async function loadInitialData() {
    try {
        showLoading();
        
        // تحميل الإحصائيات
        const stats = await fetchWithAuth('/api/reports/summary');
        if (stats.success) {
            updateStats(stats.data);
        }
        
        // تحميل المدن للفلاتر
        await loadCitiesForFilters();
        
    } catch (error) {
        console.error('Error loading initial data:', error);
        showNotification('خطأ', 'حدث خطأ أثناء تحميل البيانات الأولية', 'error');
    } finally {
        hideLoading();
    }
}

/**
 * تحديث الإحصائيات
 */
function updateStats(stats) {
    // تحديث بطاقات الإحصائيات
    const totalDonationsEl = document.getElementById('totalDonations');
    const totalDonorsEl = document.getElementById('totalDonors');
    const totalPatientsEl = document.getElementById('totalPatients');
    const urgentCasesEl = document.getElementById('urgentCases');
    
    if (totalDonationsEl) {
        totalDonationsEl.textContent = formatCurrency(stats.totalDonations || 0);
    }
    
    if (totalDonorsEl) {
        totalDonorsEl.textContent = stats.totalDonors || 0;
    }
    
    if (totalPatientsEl) {
        totalPatientsEl.textContent = stats.totalPatients || 0;
    }
    
    if (urgentCasesEl) {
        urgentCasesEl.textContent = stats.urgentCases || 0;
    }
}

/**
 * تحميل المدن للفلاتر
 */
async function loadCitiesForFilters() {
    try {
        // يمكن جلب المدن من قاعدة البيانات أو استخدام قائمة ثابتة
        const cities = [
            'الدار البيضاء', 'الرباط', 'مراكش', 'فاس', 'طنجة',
            'أكادير', 'مكناس', 'وجدة', 'القنيطرة', 'تطوان'
        ];
        
        // تحديث فلاتر المدن
        const citySelects = [
            'filterCity',
            'filterPatientCity'
        ];
        
        citySelects.forEach(selectId => {
            const select = document.getElementById(selectId);
            if (select) {
                // الحفاظ على الخيارات الموجودة
                const currentValue = select.value;
                select.innerHTML = '<option value="">جميع المدن</option>';
                
                cities.forEach(city => {
                    const option = document.createElement('option');
                    option.value = city;
                    option.textContent = city;
                    select.appendChild(option);
                });
                
                // استعادة القيمة السابقة
                select.value = currentValue;
            }
        });
        
    } catch (error) {
        console.error('Error loading cities:', error);
    }
}

/**
 * تبديل الصفحات
 */
function switchPage(pageId) {
    if (AppState.currentPage === pageId) return;
    
    AppState.currentPage = pageId;
    
    // إغلاق القائمة المتنقلة إذا كانت مفتوحة
    const navMenu = document.getElementById('navMenu');
    if (navMenu) {
        navMenu.classList.remove('active');
    }
    
    // تحميل الصفحة الجديدة
    loadCurrentPage();
    
    // تحديث عنوان URL
    window.history.pushState({}, '', `#${pageId}`);
}

/**
 * إعداد النوافذ المنبثقة
 */
function setupModals() {
    // إغلاق النوافذ
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            if (modal) {
                closeModal(modal.id);
            }
        });
    });
    
    // إغلاق بالنقر خارج المحتوى
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeModal(this.id);
            }
        });
    });
    
    // إغلاق بالضغط على زر Escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const openModal = document.querySelector('.modal.active');
            if (openModal) {
                closeModal(openModal.id);
            }
        }
    });
}

/**
 * فتح نافذة منبثقة
 */
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

/**
 * إغلاق نافذة منبثقة
 */
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        
        // مسح النموذج
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
        }
    }
}

/**
 * إعداد الأزرار العائمة
 */
function setupFAB() {
    const fabMain = document.getElementById('fabMain');
    const fabContainer = document.querySelector('.fab-container');
    
    if (fabMain && fabContainer) {
        fabMain.addEventListener('click', function() {
            fabContainer.classList.toggle('active');
        });
        
        // إغلاق الأزرار العائمة عند النقر خارجها
        document.addEventListener('click', function(e) {
            if (!fabContainer.contains(e.target) && fabContainer.classList.contains('active')) {
                fabContainer.classList.remove('active');
            }
        });
        
        // إعداد إجراءات الأزرار
        document.querySelectorAll('.fab-action').forEach(btn => {
            btn.addEventListener('click', function() {
                const action = this.getAttribute('data-action');
                handleFABAction(action);
                fabContainer.classList.remove('active');
            });
        });
    }
}

/**
 * التعامل مع إجراءات الأزرار العائمة
 */
function handleFABAction(action) {
    switch (action) {
        case 'addDonor':
            switchPage('donors');
            setTimeout(() => {
                const addBtn = document.getElementById('addDonorBtn');
                if (addBtn) addBtn.click();
            }, 300);
            break;
        case 'addDonation':
            switchPage('donations');
            setTimeout(() => {
                const addBtn = document.getElementById('addDonationBtn');
                if (addBtn) addBtn.click();
            }, 300);
            break;
        case 'addPatient':
            switchPage('patients');
            setTimeout(() => {
                const addBtn = document.getElementById('addPatientBtn');
                if (addBtn) addBtn.click();
            }, 300);
            break;
        case 'suggestCase':
            switchPage('suggestions');
            break;
    }
}

/**
 * تبديل القائمة المتنقلة
 */
function toggleMobileMenu() {
    const navMenu = document.getElementById('navMenu');
    if (navMenu) {
        navMenu.classList.toggle('active');
    }
}

/**
 * تسجيل الخروج
 */
function logout() {
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        localStorage.removeItem('token');
        localStorage.removeItem('admin');
        window.location.href = 'login.html';
    }
}

/**
 * عرض شاشة التحميل
 */
function showLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        AppState.isLoading = true;
        loadingOverlay.classList.add('active');
    }
}

/**
 * إخفاء شاشة التحميل
 */
function hideLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        AppState.isLoading = false;
        loadingOverlay.classList.remove('active');
    }
}

/**
 * إرسال طلب مع المصادقة
 */
async function fetchWithAuth(url, options = {}) {
    const defaultOptions = {
        headers: {
            'Authorization': `Bearer ${AppState.token}`,
            'Content-Type': 'application/json'
        }
    };
    
    const mergedOptions = { ...defaultOptions, ...options };
    
    try {
        const response = await fetch(url, mergedOptions);
        
        // التحقق من حالة المصادقة
        if (response.status === 401) {
            logout();
            throw new Error('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى');
        }
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || data.message || 'حدث خطأ في الخادم');
        }
        
        return data;
    } catch (error) {
        console.error('Fetch error:', error);
        throw error;
    }
}

/**
 * تنسيق العملة
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('ar-MA', {
        style: 'currency',
        currency: 'MAD',
        minimumFractionDigits: 2
    }).format(amount);
}

/**
 * تنسيق التاريخ
 */
function formatDate(dateString) {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('ar-MA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }).format(date);
}

/**
 * تنسيق التاريخ القصير
 */
function formatShortDate(dateString) {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('ar-MA', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    }).format(date);
}

/**
 * عرض إشعار
 */
function showNotification(title, message, type = 'info', duration = 5000) {
    const container = document.getElementById('notificationsContainer');
    if (!container) return;
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    notification.innerHTML = `
        <div class="notification-icon">
            <i class="fas ${icons[type] || 'fa-info-circle'}"></i>
        </div>
        <div class="notification-content">
            <div class="notification-title">${title}</div>
            <div class="notification-message">${message}</div>
        </div>
        <button class="notification-close">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    container.appendChild(notification);
    
    // إضافة مستمع لإغلاق الإشعار
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.remove();
    });
    
    // إزالة الإشعار تلقائياً بعد المدة المحددة
    if (duration > 0) {
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, duration);
    }
    
    return notification;
}

/**
 * إنشاء عنصر ترقيم الصفحات
 */
function createPagination(currentPage, totalPages, callback) {
    const pagination = document.createElement('div');
    pagination.className = 'pagination';
    
    // زر السابق
    const prevBtn = document.createElement('button');
    prevBtn.className = 'pagination-btn';
    prevBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';
    prevBtn.disabled = currentPage <= 1;
    prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            callback(currentPage - 1);
        }
    });
    pagination.appendChild(prevBtn);
    
    // أرقام الصفحات
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `pagination-btn ${i === currentPage ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.addEventListener('click', () => {
            if (i !== currentPage) {
                callback(i);
            }
        });
        pagination.appendChild(pageBtn);
    }
    
    // زر التالي
    const nextBtn = document.createElement('button');
    nextBtn.className = 'pagination-btn';
    nextBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';
    nextBtn.disabled = currentPage >= totalPages;
    nextBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            callback(currentPage + 1);
        }
    });
    pagination.appendChild(nextBtn);
    
    // معلومات الصفحة
    const info = document.createElement('span');
    info.className = 'pagination-info';
    info.textContent = `الصفحة ${currentPage} من ${totalPages}`;
    pagination.appendChild(info);
    
    return pagination;
}

/**
 * إنشاء عنصر badge للحالة
 */
function createStatusBadge(status, type = 'donor') {
    const statusMap = {
        donor: {
            active: { text: 'نشط', class: 'success' },
            inactive: { text: 'غير نشط', class: 'warning' },
            suspended: { text: 'موقوف', class: 'danger' }
        },
        donation: {
            pending: { text: 'قيد الانتظار', class: 'warning' },
            completed: { text: 'مكتمل', class: 'success' },
            cancelled: { text: 'ملغي', class: 'danger' },
            failed: { text: 'فاشل', class: 'danger' }
        },
        patient: {
            pending: { text: 'قيد الانتظار', class: 'warning' },
            active: { text: 'نشط', class: 'success' },
            completed: { text: 'مكتمل', class: 'info' },
            rejected: { text: 'مرفوض', class: 'danger' }
        }
    };
    
    const statusConfig = statusMap[type]?.[status] || { text: status, class: 'info' };
    
    const badge = document.createElement('span');
    badge.className = `badge badge-${statusConfig.class}`;
    badge.textContent = statusConfig.text;
    
    return badge;
}

// تصدير الدوال العامة
window.AppState = AppState;
window.switchPage = switchPage;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.fetchWithAuth = fetchWithAuth;
window.formatCurrency = formatCurrency;
window.formatDate = formatDate;
window.formatShortDate = formatShortDate;
window.showNotification = showNotification;
window.createPagination = createPagination;
window.createStatusBadge = createStatusBadge;
window.openModal = openModal;
window.closeModal = closeModal;