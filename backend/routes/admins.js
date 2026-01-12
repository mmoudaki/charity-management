const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');

// التحقق من صحة بيانات المدير
const validateAdmin = [
    body('full_name').trim().notEmpty().withMessage('اسم المدير مطلوب'),
    body('email').isEmail().withMessage('بريد إلكتروني غير صالح'),
    body('phone').optional().matches(/^[0-9+]{10,15}$/).withMessage('رقم هاتف غير صالح'),
    body('role').isIn(['super_admin', 'admin']).withMessage('دور غير صالح'),
    body('status').isIn(['active', 'inactive']).withMessage('حالة غير صالحة')
];

// التحقق من صحة كلمة المرور
const validatePassword = [
    body('password').isLength({ min: 6 }).withMessage('كلمة المرور يجب أن تكون على الأقل 6 أحرف'),
    body('confirm_password').custom((value, { req }) => {
        if (value !== req.body.password) {
            throw new Error('كلمة المرور غير متطابقة');
        }
        return true;
    })
];

// الحصول على جميع المديرين
router.get('/', async (req, res) => {
    try {
        const { 
            search, 
            role, 
            status,
            page = 1, 
            limit = 20
        } = req.query;
        
        const offset = (page - 1) * limit;
        
        let query = 'SELECT id, full_name, email, phone, role, status, created_at FROM admins WHERE 1=1';
        const params = [];
        
        if (search) {
            query += ' AND (full_name LIKE ? OR email LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm);
        }
        
        if (role) {
            query += ' AND role = ?';
            params.push(role);
        }
        
        if (status) {
            query += ' AND status = ?';
            params.push(status);
        }
        
        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));
        
        const admins = await db.query(query, params);
        
        // الحصول على العدد الإجمالي
        let countQuery = 'SELECT COUNT(*) as total FROM admins WHERE 1=1';
        const countParams = [];
        
        if (search) {
            countQuery += ' AND (full_name LIKE ? OR email LIKE ?)';
            const searchTerm = `%${search}%`;
            countParams.push(searchTerm, searchTerm);
        }
        
        if (role) {
            countQuery += ' AND role = ?';
            countParams.push(role);
        }
        
        if (status) {
            countQuery += ' AND status = ?';
            countParams.push(status);
        }
        
        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult.total;
        
        res.json({
            success: true,
            data: admins,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / limit),
                hasNextPage: page * limit < total,
                hasPrevPage: page > 1
            }
        });
    } catch (error) {
        console.error('Get admins error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل بيانات المديرين' 
        });
    }
});

// الحصول على مدير محدد
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const admin = await db.findOne('admins', { id });
        
        if (!admin) {
            return res.status(404).json({
                success: false,
                error: 'المدير غير موجود'
            });
        }
        
        // إزالة كلمة المرور من الاستجابة
        delete admin.password;
        
        // الحصول على إحصائيات المدير
        const [stats] = await db.query(`
            SELECT 
                COUNT(DISTINCT p.id) as assigned_patients,
                COUNT(DISTINCT d.id) as managed_donations,
                COALESCE(SUM(d.amount), 0) as total_managed_amount
            FROM admins a
            LEFT JOIN patients p ON a.id = p.assigned_admin_id
            LEFT JOIN donations d ON a.id = d.admin_id
            WHERE a.id = ?
            GROUP BY a.id
        `, [id]);
        
        res.json({
            success: true,
            data: {
                ...admin,
                stats: stats[0] || {}
            }
        });
    } catch (error) {
        console.error('Get admin error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل بيانات المدير' 
        });
    }
});

// إضافة مدير جديد
router.post('/', [...validateAdmin, ...validatePassword], async (req, res) => {
    try {
        // التحقق من صحة البيانات
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        const {
            full_name,
            email,
            phone,
            role = 'admin',
            status = 'active',
            password
        } = req.body;
        
        // التحقق من عدم تكرار البريد الإلكتروني
        const existingAdmin = await db.findOne('admins', { email });
        if (existingAdmin) {
            return res.status(400).json({
                success: false,
                error: 'البريد الإلكتروني مسجل مسبقاً'
            });
        }
        
        // تشفير كلمة المرور
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const adminData = {
            full_name,
            email,
            phone: phone || null,
            password: hashedPassword,
            role,
            status,
            created_at: new Date(),
            updated_at: new Date()
        };
        
        const result = await db.insert('admins', adminData);
        
        // إزالة كلمة المرور من الاستجابة
        delete adminData.password;
        
        res.status(201).json({
            success: true,
            message: 'تم إضافة المدير بنجاح',
            data: {
                id: result.id,
                ...adminData
            }
        });
    } catch (error) {
        console.error('Add admin error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في إضافة المدير' 
        });
    }
});

// تحديث بيانات المدير
router.put('/:id', validateAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        
        // التحقق من صحة البيانات
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        const {
            full_name,
            email,
            phone,
            role,
            status
        } = req.body;
        
        // التحقق من وجود المدير
        const existingAdmin = await db.findOne('admins', { id });
        if (!existingAdmin) {
            return res.status(404).json({
                success: false,
                error: 'المدير غير موجود'
            });
        }
        
        // التحقق من عدم تكرار البريد الإلكتروني (إذا تم تغييره)
        if (email !== existingAdmin.email) {
            const adminWithEmail = await db.findOne('admins', { email });
            if (adminWithEmail && adminWithEmail.id !== parseInt(id)) {
                return res.status(400).json({
                    success: false,
                    error: 'البريد الإلكتروني مسجل لمدير آخر'
                });
            }
        }
        
        const updateData = {
            full_name,
            email,
            phone: phone || existingAdmin.phone,
            role: role || existingAdmin.role,
            status: status || existingAdmin.status,
            updated_at: new Date()
        };
        
        const result = await db.update('admins', updateData, { id });
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: 'فشل في تحديث بيانات المدير'
            });
        }
        
        res.json({
            success: true,
            message: 'تم تحديث بيانات المدير بنجاح',
            data: updateData
        });
    } catch (error) {
        console.error('Update admin error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحديث بيانات المدير' 
        });
    }
});

// تحديث كلمة مرور المدير
router.patch('/:id/password', validatePassword, async (req, res) => {
    try {
        const { id } = req.params;
        const { password } = req.body;
        
        // التحقق من وجود المدير
        const existingAdmin = await db.findOne('admins', { id });
        if (!existingAdmin) {
            return res.status(404).json({
                success: false,
                error: 'المدير غير موجود'
            });
        }
        
        // تشفير كلمة المرور الجديدة
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const result = await db.update(
            'admins', 
            { 
                password: hashedPassword,
                updated_at: new Date() 
            }, 
            { id }
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: 'فشل في تحديث كلمة المرور'
            });
        }
        
        res.json({
            success: true,
            message: 'تم تحديث كلمة المرور بنجاح'
        });
    } catch (error) {
        console.error('Update admin password error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحديث كلمة المرور' 
        });
    }
});

// تحديث حالة المدير
router.patch('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        if (!status) {
            return res.status(400).json({
                success: false,
                error: 'الحالة مطلوبة'
            });
        }
        
        const validStatuses = ['active', 'inactive'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'حالة غير صالحة'
            });
        }
        
        // منع تعطيل الحساب الخاص
        if (id == req.user.id) {
            return res.status(400).json({
                success: false,
                error: 'لا يمكنك تعطيل حسابك الخاص'
            });
        }
        
        const result = await db.update(
            'admins', 
            { 
                status, 
                updated_at: new Date() 
            }, 
            { id }
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: 'المدير غير موجود'
            });
        }
        
        res.json({
            success: true,
            message: `تم تغيير حالة المدير إلى ${status}`
        });
    } catch (error) {
        console.error('Update admin status error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحديث حالة المدير' 
        });
    }
});

// حذف مدير
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        // التحقق من وجود المدير
        const existingAdmin = await db.findOne('admins', { id });
        if (!existingAdmin) {
            return res.status(404).json({
                success: false,
                error: 'المدير غير موجود'
            });
        }
        
        // منع حذف الحساب الخاص
        if (id == req.user.id) {
            return res.status(400).json({
                success: false,
                error: 'لا يمكنك حذف حسابك الخاص'
            });
        }
        
        // التحقق من أن المدير ليس لديه تبرعات مرتبطة
        const [relatedDonations] = await db.query(
            'SELECT COUNT(*) as count FROM donations WHERE admin_id = ?',
            [id]
        );
        
        if (relatedDonations.count > 0) {
            return res.status(400).json({
                success: false,
                error: 'لا يمكن حذف مدير لديه تبرعات مرتبطة'
            });
        }
        
        // تحويل الحالة إلى غير نشط بدلاً من الحذف الفعلي
        await db.update(
            'admins', 
            { 
                status: 'inactive', 
                updated_at: new Date() 
            }, 
            { id }
        );
        
        res.json({
            success: true,
            message: 'تم تعطيل حساب المدير بنجاح'
        });
    } catch (error) {
        console.error('Delete admin error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في حذف المدير' 
        });
    }
});

// الحصول على إحصائيات المدير
router.get('/:id/stats', async (req, res) => {
    try {
        const { id } = req.params;
        const { start_date, end_date } = req.query;
        
        let dateFilter = '';
        const params = [id];
        
        if (start_date && end_date) {
            dateFilter = 'AND d.donation_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        }
        
        // إحصائيات التبرعات
        const [donationStats] = await db.query(`
            SELECT 
                COUNT(DISTINCT d.id) as total_donations,
                COALESCE(SUM(d.amount), 0) as total_amount,
                AVG(d.amount) as average_amount,
                COUNT(DISTINCT d.donor_id) as unique_donors,
                COUNT(DISTINCT d.patient_id) as unique_patients,
                MIN(d.donation_date) as first_donation,
                MAX(d.donation_date) as last_donation
            FROM donations d
            WHERE d.admin_id = ? ${dateFilter}
        `, params);
        
        // إحصائيات المحتاجين
        const [patientStats] = await db.query(`
            SELECT 
                COUNT(DISTINCT p.id) as total_patients,
                SUM(p.family_members) as total_family_members,
                SUM(p.total_received) as total_received,
                COUNT(CASE WHEN p.priority_level = 'urgent' THEN 1 END) as urgent_patients,
                COUNT(CASE WHEN p.status = 'helped' THEN 1 END) as helped_patients
            FROM patients p
            WHERE p.assigned_admin_id = ?
        `, [id]);
        
        // التبرعات الشهرية للمدير
        const [monthlyStats] = await db.query(`
            SELECT 
                d.month_year,
                COUNT(*) as donation_count,
                SUM(d.amount) as total_amount
            FROM donations d
            WHERE d.admin_id = ?
            AND d.month_year >= DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 6 MONTH), '%Y-%m')
            GROUP BY d.month_year
            ORDER BY d.month_year DESC
            LIMIT 6
        `, [id]);
        
        res.json({
            success: true,
            data: {
                donations: donationStats[0] || {},
                patients: patientStats[0] || {},
                monthly: monthlyStats
            }
        });
    } catch (error) {
        console.error('Get admin stats error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل إحصائيات المدير' 
        });
    }
});

// الحصول على تبرعات المدير
router.get('/:id/donations', async (req, res) => {
    try {
        const { id } = req.params;
        const { page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;
        
        const donations = await db.query(`
            SELECT 
                d.*,
                dr.full_name as donor_name,
                dr.phone as donor_phone,
                p.full_name as patient_name,
                p.city as patient_city
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            LEFT JOIN patients p ON d.patient_id = p.id
            WHERE d.admin_id = ?
            ORDER BY d.donation_date DESC
            LIMIT ? OFFSET ?
        `, [id, parseInt(limit), parseInt(offset)]);
        
        const [countResult] = await db.query(
[O            'SELECT COUNT(*) as total FROM donations WHERE admin_id = ?',
            [id]
        );
        
        res.json({
            success: true,
            data: donations,
            pagination: {
                total: countResult.total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(countResult.total / limit)
            }
        });
    } catch (error) {
        console.error('Get admin donations error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل تبرعات المدير' 
        });
    }
});

module.exports = router;
