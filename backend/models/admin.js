const bcrypt = require('bcryptjs');

class Admin {
    constructor(data) {
        this.id = data.id;
        this.full_name = data.full_name;
        this.email = data.email;
        this.password = data.password;
        this.phone = data.phone;
        this.role = data.role;
        this.status = data.status;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    // التحقق من صحة البيانات
    validate() {
        const errors = [];
        
        if (!this.full_name || this.full_name.trim().length < 2) {
            errors.push('اسم المدير يجب أن يكون على الأقل حرفين');
        }
        
        if (!this.email || !this.isValidEmail(this.email)) {
            errors.push('بريد إلكتروني غير صالح');
        }
        
        if (!this.password || this.password.length < 6) {
            errors.push('كلمة المرور يجب أن تكون على الأقل 6 أحرف');
        }
        
        if (this.phone && !this.isValidPhone(this.phone)) {
            errors.push('رقم هاتف غير صالح');
        }
        
        if (!this.role || !this.isValidRole(this.role)) {
            errors.push('دور غير صالح');
        }
        
        if (!this.status || !this.isValidStatus(this.status)) {
            errors.push('حالة غير صالحة');
        }
        
        return errors;
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    isValidPhone(phone) {
        const phoneRegex = /^[0-9+]{10,15}$/;
        return phoneRegex.test(phone);
    }

    isValidRole(role) {
        const validRoles = ['super_admin', 'admin'];
        return validRoles.includes(role);
    }

    isValidStatus(status) {
        const validStatuses = ['active', 'inactive'];
        return validStatuses.includes(status);
    }

    // تشفير كلمة المرور
    async hashPassword() {
        if (this.password && !this.password.startsWith('$2a$') && !this.password.startsWith('$2b$')) {
            this.password = await bcrypt.hash(this.password, 10);
        }
    }

    // التحقق من كلمة المرور
    async verifyPassword(password) {
        return await bcrypt.compare(password, this.password);
    }

    // الحصول على نص الدور
    getRoleText() {
        const roleMap = {
            'super_admin': 'مدير عام',
            'admin': 'مدير'
        };
        return roleMap[this.role] || this.role;
    }

    getStatusText() {
        const statusMap = {
            'active': 'نشط',
            'inactive': 'غير نشط'
        };
        return statusMap[this.status] || this.status;
    }

    // التحقق من كون المدير عام
    isSuperAdmin() {
        return this.role === 'super_admin';
    }

    // التحقق من كون الحساب نشط
    isActive() {
        return this.status === 'active';
    }

    // توليد توكن للمصادقة
    generateToken(secret, expiresIn = '24h') {
        const jwt = require('jsonwebtoken');
        return jwt.sign(
            {
                id: this.id,
                email: this.email,
                role: this.role,
                name: this.full_name
            },
            secret,
            { expiresIn }
        );
    }

    // تحديث بيانات المدير
    update(data) {
        if (data.full_name) this.full_name = data.full_name;
        if (data.email) this.email = data.email;
        if (data.phone !== undefined) this.phone = data.phone;
        if (data.role) this.role = data.role;
        if (data.status) this.status = data.status;
        if (data.password) this.password = data.password;
        this.updated_at = new Date();
    }

    // تحويل إلى كائن عادي (بدون كلمة المرور)
    toJSON() {
        return {
            id: this.id,
            full_name: this.full_name,
            email: this.email,
            phone: this.phone,
            role: this.role,
            role_text: this.getRoleText(),
            status: this.status,
            status_text: this.getStatusText(),
            is_super_admin: this.isSuperAdmin(),
            is_active: this.isActive(),
            created_at: this.created_at,
            updated_at: this.updated_at
        };
    }

    // تحويل إلى كائن كامل (للأغراض الداخلية)
    toFullJSON() {
        return {
            id: this.id,
            full_name: this.full_name,
            email: this.email,
            password: this.password,
            phone: this.phone,
            role: this.role,
            status: this.status,
            created_at: this.created_at,
            updated_at: this.updated_at
        };
    }
}

module.exports = Admin;
