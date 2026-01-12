class Patient {
    constructor(data) {
        this.id = data.id;
        this.full_name = data.full_name;
        this.age = data.age;
        this.city = data.city;
        this.address = data.address;
        this.phone = data.phone;
        this.family_members = data.family_members;
        this.monthly_income = data.monthly_income;
        this.situation = data.situation;
        this.priority_level = data.priority_level;
        this.status = data.status;
        this.suggested_by = data.suggested_by;
        this.assigned_admin_id = data.assigned_admin_id;
        this.total_received = data.total_received;
        this.notes = data.notes;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
        
        // بيانات العلاقات
        this.suggested_by_name = data.suggested_by_name;
        this.assigned_admin_name = data.assigned_admin_name;
    }

    // التحقق من صحة البيانات
    validate() {
        const errors = [];
        
        if (!this.full_name || this.full_name.trim().length < 2) {
            errors.push('اسم المحتاج يجب أن يكون على الأقل حرفين');
        }
        
        if (!this.city || this.city.trim().length < 2) {
            errors.push('المدينة مطلوبة');
        }
        
        if (!this.situation || this.situation.trim().length < 10) {
            errors.push('وصف الوضعية يجب أن يكون على الأقل 10 أحرف');
        }
        
        if (this.age && (this.age < 0 || this.age > 120)) {
            errors.push('العمر غير صالح');
        }
        
        if (this.family_members && this.family_members < 1) {
            errors.push('عدد أفراد الأسرة يجب أن يكون على الأقل 1');
        }
        
        if (this.monthly_income && this.monthly_income < 0) {
            errors.push('الدخل الشهري غير صالح');
        }
        
        if (!this.priority_level || !this.isValidPriorityLevel(this.priority_level)) {
            errors.push('مستوى أولوية غير صالح');
        }
        
        if (!this.status || !this.isValidStatus(this.status)) {
            errors.push('حالة غير صالحة');
        }
        
        return errors;
    }

    isValidPriorityLevel(level) {
        const validLevels = ['low', 'medium', 'high', 'urgent'];
        return validLevels.includes(level);
    }

    isValidStatus(status) {
        const validStatuses = ['pending', 'active', 'helped', 'rejected'];
        return validStatuses.includes(status);
    }

    // الحصول على نص الأولوية
    getPriorityText() {
        const priorityMap = {
            'urgent': 'عاجل',
            'high': 'مرتفع',
            'medium': 'متوسط',
            'low': 'منخفض'
        };
        return priorityMap[this.priority_level] || this.priority_level;
    }

    getStatusText() {
        const statusMap = {
            'pending': 'قيد المراجعة',
            'active': 'نشط',
            'helped': 'تم المساعدة',
            'rejected': 'مرفوض'
        };
        return statusMap[this.status] || this.status;
    }

    // الحصول على لون الأولوية
    getPriorityColor() {
        const colorMap = {
            'urgent': '#dc3545', // أحمر
            'high': '#fd7e14',   // برتقالي
            'medium': '#ffc107',  // أصفر
            'low': '#28a745'      // أخضر
        };
        return colorMap[this.priority_level] || '#6c757d';
    }

    getStatusColor() {
        const colorMap = {
            'pending': '#ffc107',  // أصفر
            'active': '#17a2b8',   // أزرق
            'helped': '#28a745',   // أخضر
            'rejected': '#dc3545'  // أحمر
        };
        return colorMap[this.status] || '#6c757d';
    }

    // التحقق من كون الحالة عاجلة
    isUrgent() {
        return this.priority_level === 'urgent';
    }

    // التحقق من كون الحالة نشطة
    isActive() {
        return this.status === 'active';
    }

    // التحقق من كون الحالة تمت المساعدة
    isHelped() {
        return this.status === 'helped';
    }

    // حساب متوسط الدخل للفرد
    getIncomePerPerson() {
        if (!this.monthly_income || !this.family_members) {
            return 0;
        }
        return this.monthly_income / this.family_members;
    }

    // تحديث بعد تبرع جديد
    updateAfterDonation(amount) {
        this.total_received = (this.total_received || 0) + amount;
    }

    // تنسيق الدخل
    formatIncome() {
        if (!this.monthly_income) {
            return 'غير محدد';
        }
        
        return new Intl.NumberFormat('ar-MA', {
            style: 'currency',
            currency: 'MAD',
            minimumFractionDigits: 0
        }).format(this.monthly_income);
    }

    // تنسيق المبلغ المستلم
    formatTotalReceived() {
        if (!this.total_received) {
            return '0.00 درهم';
        }
        
        return new Intl.NumberFormat('ar-MA', {
            style: 'currency',
            currency: 'MAD',
            minimumFractionDigits: 2
        }).format(this.total_received);
    }

    // الحصول على وصف مختصر للوضعية
    getSituationSummary(maxLength = 100) {
        if (!this.situation) {
            return '';
        }
        
        if (this.situation.length <= maxLength) {
            return this.situation;
        }
        
        return this.situation.substring(0, maxLength) + '...';
    }

    // تحويل إلى كائن عادي
    toJSON() {
        return {
            id: this.id,
            full_name: this.full_name,
            age: this.age,
            city: this.city,
            address: this.address,
            phone: this.phone,
            family_members: this.family_members,
            monthly_income: this.monthly_income,
            formatted_income: this.formatIncome(),
            income_per_person: this.getIncomePerPerson(),
            formatted_income_per_person: this.getIncomePerPerson() > 0 ? 
                new Intl.NumberFormat('ar-MA', {
                    style: 'currency',
                    currency: 'MAD',
                    minimumFractionDigits: 0
                }).format(this.getIncomePerPerson()) : 'غير محدد',
            situation: this.situation,
            situation_summary: this.getSituationSummary(),
            priority_level: this.priority_level,
            priority_text: this.getPriorityText(),
            priority_color: this.getPriorityColor(),
            status: this.status,
            status_text: this.getStatusText(),
            status_color: this.getStatusColor(),
            suggested_by: this.suggested_by,
            assigned_admin_id: this.assigned_admin_id,
            total_received: this.total_received,
            formatted_total_received: this.formatTotalReceived(),
            notes: this.notes,
            is_urgent: this.isUrgent(),
            is_active: this.isActive(),
            is_helped: this.isHelped(),
            created_at: this.created_at,
            updated_at: this.updated_at,
            
            // بيانات العلاقات
            suggested_by_name: this.suggested_by_name,
            assigned_admin_name: this.assigned_admin_name
        };
    }
}

module.exports = Patient;
