class Donation {
    constructor(data) {
        this.id = data.id;
        this.donor_id = data.donor_id;
        this.patient_id = data.patient_id;
        this.admin_id = data.admin_id;
        this.amount = data.amount;
        this.donation_date = data.donation_date;
        this.month_year = data.month_year;
        this.donation_type = data.donation_type;
        this.payment_status = data.payment_status;
        this.receipt_number = data.receipt_number;
        this.notes = data.notes;
        this.is_monthly = data.is_monthly;
        this.is_manual = data.is_manual;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
        
        // بيانات العلاقات
        this.donor_name = data.donor_name;
        this.donor_phone = data.donor_phone;
        this.donor_city = data.donor_city;
        this.patient_name = data.patient_name;
        this.patient_city = data.patient_city;
        this.admin_name = data.admin_name;
    }

    // التحقق من صحة البيانات
    validate() {
        const errors = [];
        
        if (!this.donor_id) {
            errors.push('معرف المتبرع مطلوب');
        }
        
        if (!this.amount || this.amount <= 0) {
            errors.push('المبلغ يجب أن يكون أكبر من 0');
        }
        
        if (!this.donation_date || !this.isValidDate(this.donation_date)) {
            errors.push('تاريخ غير صالح');
        }
        
        if (!this.donation_type || !this.isValidDonationType(this.donation_type)) {
            errors.push('نوع تبرع غير صالح');
        }
        
        if (!this.payment_status || !this.isValidPaymentStatus(this.payment_status)) {
            errors.push('حالة دفع غير صالحة');
        }
        
        return errors;
    }

    isValidDate(dateString) {
        const date = new Date(dateString);
        return date instanceof Date && !isNaN(date);
    }

    isValidDonationType(type) {
        const validTypes = ['cash', 'bank_transfer', 'online', 'other'];
        return validTypes.includes(type);
    }

    isValidPaymentStatus(status) {
        const validStatuses = ['pending', 'completed', 'failed'];
        return validStatuses.includes(status);
    }

    // الحصول على نص الحالة
    getPaymentStatusText() {
        const statusMap = {
            'pending': 'قيد الانتظار',
            'completed': 'مكتمل',
            'failed': 'فاشل'
        };
        return statusMap[this.payment_status] || this.payment_status;
    }

    getDonationTypeText() {
        const typeMap = {
            'cash': 'نقدي',
            'bank_transfer': 'تحويل بنكي',
            'online': 'إلكتروني',
            'other': 'آخر'
        };
        return typeMap[this.donation_type] || this.donation_type;
    }

    // التحقق من اكتمال الدفع
    isCompleted() {
        return this.payment_status === 'completed';
    }

    // التحقق من كون التبرع شهرياً
    isMonthly() {
        return this.is_monthly === 1 || this.is_monthly === true;
    }

    // التحقق من كون التبرع يدوياً
    isManual() {
        return this.is_manual === 1 || this.is_manual === true;
    }

    // توليد رقم إيصال
    generateReceiptNumber() {
        if (this.receipt_number) {
            return this.receipt_number;
        }
        
        const timestamp = Date.now();
        const random = Math.random().toString(36).substr(2, 9).toUpperCase();
        return `RCPT-${timestamp}-${random}`;
    }

    // الحصول على شهر السنة
    getMonthYear() {
        if (this.month_year) {
            return this.month_year;
        }
        
        const date = new Date(this.donation_date);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}`;
    }

    // تنسيق المبلغ
    formatAmount() {
        return new Intl.NumberFormat('ar-MA', {
            style: 'currency',
            currency: 'MAD',
            minimumFractionDigits: 2
        }).format(this.amount);
    }

    // تنسيق التاريخ
    formatDate() {
        if (!this.donation_date) {
            return '';
        }
        
        const date = new Date(this.donation_date);
        return date.toLocaleDateString('ar-MA', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    // تحويل إلى كائن عادي
    toJSON() {
        return {
            id: this.id,
            donor_id: this.donor_id,
            patient_id: this.patient_id,
            admin_id: this.admin_id,
            amount: this.amount,
            formatted_amount: this.formatAmount(),
            donation_date: this.donation_date,
            formatted_date: this.formatDate(),
            month_year: this.month_year || this.getMonthYear(),
            donation_type: this.donation_type,
            donation_type_text: this.getDonationTypeText(),
            payment_status: this.payment_status,
            payment_status_text: this.getPaymentStatusText(),
            receipt_number: this.receipt_number || this.generateReceiptNumber(),
            notes: this.notes,
            is_monthly: this.is_monthly,
            is_monthly_text: this.isMonthly() ? 'نعم' : 'لا',
            is_manual: this.is_manual,
            is_manual_text: this.isManual() ? 'نعم' : 'لا',
            is_completed: this.isCompleted(),
            created_at: this.created_at,
            updated_at: this.updated_at,
            
            // بيانات العلاقات
            donor_name: this.donor_name,
            donor_phone: this.donor_phone,
            donor_city: this.donor_city,
            patient_name: this.patient_name,
            patient_city: this.patient_city,
            admin_name: this.admin_name
        };
    }
}

module.exports = Donation;
