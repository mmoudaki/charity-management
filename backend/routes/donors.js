const express = require('express');
const router = express.Router();
const db = require('../db');
const { body, validationResult } = require('express-validator');

// التحقق من صحة بيانات المتبرع
const validateDonor = [
    body('full_name').trim().notEmpty().withMessage('اسم المتبرع مطلوب'),
    body('email').isEmail().withMessage('بريد إلكتروني غير صالح'),
    body('phone').matches(/^[0-9+]{10,15}$/).withMessage('رقم هاتف غير صالح'),
    body('city').notEmpty().withMessage('المدينة مطلوبة'),
    body('monthly_donation').isFloat({ min: 0 }).withMessage('قيمة غير صالحة للتبرع الشهري')
];

// الحصول على جميع المتبرعين
router.get('/', async (req, res) => {
    try {
        const { 
            search, 
            city, 
            status, 
            donation_status,
            page = 1, 
            limit = 20,
            sort_by = 'created_at',
            sort_order = 'DESC'
        } = req.query;
        
        const offset = (page - 1) * limit;
        
        // بناء الاستعلام
        let query = `
            SELECT 
                d.*,
                COUNT(dn.id) as total_donations_count,
                COALESCE(SUM(dn.amount), 0) as total_donations_amount,
                MAX(dn.donation_date) as last_donation_date
            FROM donors d
            LEFT JOIN donations dn ON d.id = dn.donor_id
            WHERE 1=1
        `;
        
        const params = [];
        
        if (search) {
            query += ' AND (d.full_name LIKE ? OR d.email LIKE ? OR d.phone LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        if (city) {
            query += ' AND d.city = ?';
            params.push(city);
        }
        
        if (status) {
            query += ' AND d.status = ?';
            params.push(status);
        }
        
        if (donation_status) {
            query += ' AND d.donation_status = ?';
            params.push(donation_status);
        }
        
        // إضافة التجميع والترتيب
        query += ' GROUP BY d.id';
        
        // التحقق من صحة عمود الترتيب
        const validSortColumns = ['full_name', 'city', 'created_at', 'total_donations_amount', 'last_donation_date'];
        const sortColumn = validSortColumns.includes(sort_by) ? sort_by : 'created_at';
        const sortDirection = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        
        query += ` ORDER BY ${sortColumn} ${sortDirection}`;
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));
        
        // تنفيذ الاستعلام
        const donors = await db.query(query, params);
        
        // الحصول على العدد الإجمالي
        let countQuery = 'SELECT COUNT(*) as total FROM donors d WHERE 1=1';
        const countParams = [];
        
        if (search) {
            countQuery += ' AND (d.full_name LIKE ? OR d.email LIKE ? OR d.phone LIKE ?)';
            const searchTerm = `%${search}%`;
            countParams.push(searchTerm, searchTerm, searchTerm);
        }
        
        if (city) {
            countQuery += ' AND d.city = ?';
            countParams.push(city);
        }
        
        if (status) {
            countQuery += ' AND d.status = ?';
            countParams.push(status);
        }
        
        if (donation_status) {
            countQuery += ' AND d.donation_status = ?';
            countParams.push(donation_status);
        }
        
        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult.total;
        
        res.json({
            success: true,
            data: donors,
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
        console.error('Get donors error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل بيانات المتبرعين' 
        });
    }
});

// الحصول على متبرع محدد
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const donor = await db.findOne('donors', { id });
        
        if (!donor) {
            return res.status(404).json({
                success: false,
                error: 'المتبرع غير موجود'
            });
        }
        
        // الحصول على تبرعات المتبرع
        const donations = await db.query(`
            SELECT d.*, p.full_name as patient_name 
            FROM donations d
            LEFT JOIN patients p ON d.patient_id = p.id
            WHERE d.donor_id = ?
            ORDER BY d.donation_date DESC
            LIMIT 10
        `, [id]);
        
        // الحصول على إحصائيات المتبرع
        const stats = await db.query(`
            SELECT 
                COUNT(*) as total_donations,
                SUM(amount) as total_amount,
                MIN(donation_date) as first_donation,
                MAX(donation_date) as last_donation
            FROM donations 
            WHERE donor_id = ?
        `, [id]);
        
        res.json({
            success: true,
            data: {
                ...donor,
                donations,
                stats: stats[0] || {}
            }
        });
    } catch (error) {
        console.error('Get donor error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل بيانات المتبرع' 
        });
    }
});

// إضافة متبرع جديد
router.post('/', validateDonor, async (req, res) => {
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
            city,
            address,
            donor_type = 'individual',
            monthly_donation = 0,
            donation_status = 'active',
            notes
        } = req.body;
        
        // التحقق من عدم تكرار البريد الإلكتروني
        const existingDonor = await db.findOne('donors', { email });
        if (existingDonor) {
            return res.status(400).json({
                success: false,
                error: 'البريد الإلكتروني مسجل مسبقاً'
            });
        }
        
        const donorData = {
            full_name,
            email,
            phone,
            city,
            address: address || null,
            donor_type,
            monthly_donation,
            donation_status,
            notes: notes || null,
            status: 'active',
            created_at: new Date(),
            updated_at: new Date()
        };
        
        const result = await db.insert('donors', donorData);
        
        res.status(201).json({
            success: true,
            message: 'تم إضافة المتبرع بنجاح',
            data: {
                id: result.id,
                ...donorData
            }
        });
    } catch (error) {
        console.error('Add donor error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في إضافة المتبرع' 
        });
    }
});

// تحديث بيانات المتبرع
router.put('/:id', validateDonor, async (req, res) => {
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
            city,
            address,
            donor_type,
            monthly_donation,
            donation_status,
            notes,
            status
        } = req.body;
        
        // التحقق من وجود المتبرع
        const existingDonor = await db.findOne('donors', { id });
        if (!existingDonor) {
            return res.status(404).json({
                success: false,
                error: 'المتبرع غير موجود'
            });
        }
        
        // التحقق من عدم تكرار البريد الإلكتروني (إذا تم تغييره)
        if (email !== existingDonor.email) {
            const donorWithEmail = await db.findOne('donors', { email });
            if (donorWithEmail && donorWithEmail.id !== parseInt(id)) {
                return res.status(400).json({
                    success: false,
                    error: 'البريد الإلكتروني مسجل لمتبرع آخر'
                });
            }
        }
        
        const updateData = {
            full_name,
            email,
            phone,
            city,
            address: address || null,
            donor_type: donor_type || existingDonor.donor_type,
            monthly_donation: monthly_donation || existingDonor.monthly_donation,
            donation_status: donation_status || existingDonor.donation_status,
            notes: notes || existingDonor.notes,
            status: status || existingDonor.status,
            updated_at: new Date()
        };
        
        const result = await db.update('donors', updateData, { id });
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: 'فشل في تحديث بيانات المتبرع'
            });
        }
        
        res.json({
            success: true,
            message: 'تم تحديث بيانات المتبرع بنجاح',
            data: updateData
        });
    } catch (error) {
        console.error('Update donor error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحديث بيانات المتبرع' 
        });
    }
});

// تحديث حالة تبرعات المتبرع
router.patch('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { donation_status } = req.body;
        
        if (!donation_status) {
            return res.status(400).json({
                success: false,
                error: 'حالة التبرع مطلوبة'
            });
        }
        
        const validStatuses = ['active', 'paused', 'cancelled'];
        if (!validStatuses.includes(donation_status)) {
            return res.status(400).json({
                success: false,
                error: 'حالة تبرع غير صالحة'
            });
        }
        
        const result = await db.update(
            'donors', 
            { 
                donation_status, 
                updated_at: new Date() 
            }, 
            { id }
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: 'المتبرع غير موجود'
            });
        }
        
        res.json({
            success: true,
            message: `تم تغيير حالة تبرعات المتبرع إلى ${donation_status}`
        });
    } catch (error) {
        console.error('Update donor status error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحديث حالة المتبرع' 
        });
    }
});

// حذف متبرع
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        // التحقق من وجود المتبرع
        const existingDonor = await db.findOne('donors', { id });
        if (!existingDonor) {
            return res.status(404).json({
                success: false,
                error: 'المتبرع غير موجود'
            });
        }
        
        // تحويل الحالة إلى غير نشط بدلاً من الحذف الفعلي
        await db.update(
            'donors', 
            { 
                status: 'inactive', 
                updated_at: new Date() 
            }, 
            { id }
        );
        
        res.json({
            success: true,
            message: 'تم تعطيل حساب المتبرع بنجاح'
        });
    } catch (error) {
        console.error('Delete donor error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في حذف المتبرع' 
        });
    }
});

// الحصول على تبرعات المتبرع
router.get('/:id/donations', async (req, res) => {
    try {
        const { id } = req.params;
        const { page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;
        
        const donations = await db.query(`
            SELECT 
                d.*,
                p.full_name as patient_name,
                p.city as patient_city,
                a.full_name as admin_name
            FROM donations d
            LEFT JOIN patients p ON d.patient_id = p.id
            LEFT JOIN admins a ON d.admin_id = a.id
            WHERE d.donor_id = ?
            ORDER BY d.donation_date DESC
            LIMIT ? OFFSET ?
        `, [id, parseInt(limit), parseInt(offset)]);
        
        const [countResult] = await db.query(
            'SELECT COUNT(*) as total FROM donations WHERE donor_id = ?',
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
        console.error('Get donor donations error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل تبرعات المتبرع' 
        });
    }
});

// الحصول على التبرعات الشهرية للمتبرع
router.get('/:id/monthly-donations', async (req, res) => {
    try {
        const { id } = req.params;
        
        const monthlyDonations = await db.query(`
            SELECT 
                month_year,
                expected_amount,
                actual_amount,
                payment_date,
                status,
                notes
            FROM monthly_donation_logs
            WHERE donor_id = ?
            ORDER BY month_year DESC
            LIMIT 12
        `, [id]);
        
        res.json({
            success: true,
            data: monthlyDonations
        });
    } catch (error) {
        console.error('Get monthly donations error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل التبرعات الشهرية' 
        });
    }
});

module.exports = router;
