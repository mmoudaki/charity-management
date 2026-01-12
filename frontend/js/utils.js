// ===== دوال مساعدة عامة =====

// تنسيق العملة
function formatCurrency(amount, currency = 'MAD') {
    if (amount === null || amount === undefined) {
        return '0.00 درهم';
    }
    
    return new Intl.NumberFormat('ar-MA', {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

// تنسيق التاريخ
function formatDate(dateString, format = 'relative') {
    if (!dateString) return 'غير محدد';
    
    const date = new Date(dateString);
    
    if (format === 'relative') {
        return moment(date).fromNow();
    } else if (format === 'short') {
        return date.toLocaleDateString('ar-MA', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    } else {
        return date.toLocaleDateString('ar-MA', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
}

// تنسيق الأرقام
function formatNumber(number) {
    if (number === null || number === undefined) {
        return '0';
    }
    
    return new Intl.NumberFormat('ar-MA').format(number);
}

// اختصار النص
function truncateText(text, maxLength = 100) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    
    return text.substring(0, maxLength) + '...';
}

// التحقق من البريد الإلكتروني
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// التحقق من رقم الهاتف
function isValidPhone(phone) {
    const phoneRegex = /^[0-9+]{10,15}$/;
    return phoneRegex.test(phone);
}

// إنشاء معرف فريد
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// نسخ النص للحافظة
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        app?.showToast('تم نسخ النص', 'success');
    }).catch(err => {
        console.error('Failed to copy:', err);
        app?.showToast('فشل نسخ النص', 'error');
    });
}

// تنزيل الملف
function downloadFile(content, fileName, type = 'text/plain') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// تصدير البيانات كـ CSV
function exportToCSV(data, filename) {
    if (!data || data.length === 0) {
        app?.showToast('لا توجد بيانات للتصدير', 'warning');
        return;
    }
    
    const headers = Object.keys(data[0]);
    const csvRows = [];
    
    // إضافة الرأس
    csvRows.push(headers.join(','));
    
    // إضافة الصفوف
    for (const row of data) {
        const values = headers.map(header => {
            const value = row[header];
            if (value === null || value === undefined) {
                return '';
            }
            if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
                return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
        });
        csvRows.push(values.join(','));
    }
    
    const csvString = csvRows.join('\n');
    downloadFile(csvString, `${filename}.csv`, 'text/csv');
}

// قراءة ملف
function readFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (event) => {
            resolve(event.target.result);
        };
        
        reader.onerror = (error) => {
            reject(error);
        };
        
        reader.readAsText(file);
    });
}

// تحميل الصورة
function loadImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = event.target.result;
        };
        
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// ضغط الصورة
function compressImage(file, maxWidth = 800, maxHeight = 800, quality = 0.8) {
    return new Promise((resolve, reject) => {
        loadImage(file).then(img => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            
            if (width > height) {
                if (width > maxWidth) {
                    height *= maxWidth / width;
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width *= maxHeight / height;
                    height = maxHeight;
                }
            }
            
            canvas.width = width;
            canvas.height = height;
            
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            
            canvas.toBlob(blob => {
                resolve(blob);
            }, 'image/jpeg', quality);
        }).catch(reject);
    });
}

// التحقق من اتصال الإنترنت
function checkInternetConnection() {
    return navigator.onLine;
}

// إضافة تأخير
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// معالجة الأخطاء
function handleError(error, context = '') {
    console.error(`Error in ${context}:`, error);
    
    let message = 'حدث خطأ غير متوقع';
    
    if (error.response) {
        // خطأ من الخادم
        message = error.response.data?.error || `خطأ ${error.response.status}`;
    } else if (error.request) {
        // لم يتم استلام رد
        message = 'فشل الاتصال بالخادم';
    } else {
        // خطأ في الإعداد
        message = error.message || 'حدث خطأ';
    }
    
    app?.showToast(message, 'error');
    return message;
}

// التحقق من الصلاحيات
function checkPermission(requiredPermission) {
    const user = app?.currentUser;
    if (!user) return false;
    
    // هذا مثال - يجب تعديله حسب نظام الصلاحيات الخاص بك
    if (user.role === 'super_admin') return true;
    
    const permissions = {
        'admin': ['view_donors', 'edit_donors', 'view_donations', 'add_donations'],
        'user': ['view_donors', 'view_donations']
    };
    
    return permissions[user.role]?.includes(requiredPermission) || false;
}

// تحويل البيانات للعرض في الجداول
function prepareTableData(data, fields) {
    if (!data || !Array.isArray(data)) return [];
    
    return data.map(item => {
        const row = {};
        fields.forEach(field => {
            if (typeof field === 'string') {
                row[field] = item[field];
            } else if (typeof field === 'object') {
                const { key, transform } = field;
                row[key] = transform ? transform(item[key], item) : item[key];
            }
        });
        return row;
    });
}

// إنشاء خيارات التصفية
function createFilterOptions(data, field, labelField = null) {
    if (!data || !Array.isArray(data)) return [];
    
    const uniqueValues = [...new Set(data.map(item => item[field]))].filter(value => value);
    
    return uniqueValues.map(value => ({
        value: value,
        label: labelField ? data.find(item => item[field] === value)?.[labelField] || value : value
    }));
}

// معالجة البحث
function filterData(data, searchTerm, searchFields) {
    if (!searchTerm || !searchFields || !Array.isArray(searchFields)) {
        return data;
    }
    
    const term = searchTerm.toLowerCase();
    
    return data.filter(item => {
        return searchFields.some(field => {
            const value = item[field];
            if (value && typeof value === 'string') {
                return value.toLowerCase().includes(term);
            }
            return false;
        });
    });
}

// فرز البيانات
function sortData(data, field, direction = 'asc') {
    if (!data || !Array.isArray(data)) return [];
    
    return [...data].sort((a, b) => {
        let aValue = a[field];
        let bValue = b[field];
        
        // معالجة القيم الفارغة
        if (aValue === null || aValue === undefined) aValue = '';
        if (bValue === null || bValue === undefined) bValue = '';
        
        // التحقق من الأرقام
        if (typeof aValue === 'number' && typeof bValue === 'number') {
            return direction === 'asc' ? aValue - bValue : bValue - aValue;
        }
        
        // التحويل إلى نص للمقارنة
        aValue = String(aValue).toLowerCase();
        bValue = String(bValue).toLowerCase();
        
        if (aValue < bValue) return direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return direction === 'asc' ? 1 : -1;
        return 0;
    });
}

// تقسيم البيانات إلى صفحات
function paginateData(data, page, pageSize) {
    if (!data || !Array.isArray(data)) {
        return { data: [], total: 0, pages: 0 };
    }
    
    const total = data.length;
    const pages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    
    return {
        data: data.slice(start, end),
        total: total,
        pages: pages,
        currentPage: page,
        pageSize: pageSize
    };
}

// إنشاء مخطط بيانات
function createChartData(data, labelField, valueField) {
    if (!data || !Array.isArray(data)) {
        return { labels: [], datasets: [] };
    }
    
    const labels = data.map(item => item[labelField]);
    const values = data.map(item => item[valueField]);
    
    return {
        labels: labels,
        datasets: [{
            label: valueField,
            data: values,
            backgroundColor: 'rgba(54, 162, 235, 0.2)',
            borderColor: 'rgba(54, 162, 235, 1)',
            borderWidth: 1
        }]
    };
}

// تصدير الدوال للاستخدام العام
window.utils = {
    formatCurrency,
    formatDate,
    formatNumber,
    truncateText,
    isValidEmail,
    isValidPhone,
    generateId,
    copyToClipboard,
    downloadFile,
    exportToCSV,
    readFile,
    loadImage,
    compressImage,
    checkInternetConnection,
    delay,
    handleError,
    checkPermission,
    prepareTableData,
    createFilterOptions,
    filterData,
    sortData,
    paginateData,
    createChartData
};
