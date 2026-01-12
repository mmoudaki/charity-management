const express = require('express');
const router = express.Router();
const db = require('../db');
const { body, validationResult } = require('express-validator');

// التحقق من صحة بيانات المحتاج
const validatePatient = [
    body('full_name').trim().notEmpty().withMessage('اسم المحتاج مطلوب'),
    body('city').notEmpty().withMessage('المدينة مطلوبة'),
    body('situation').notEmpty().withMessage('وصف الوضعية مطلوب'),
    body('priority_level').isIn(['low', 'medium', 'high', 'urgent']).withMessage('مستوى أولوية غير صالح')
];

// الحصول على جميع المحتاجين
router.get('/', async (req, res) => {
    try {
        const { 
            search, 
            city, 
            status, 
            priority_level,
            suggested_by,
            assigned_admin_id,
            page = 1, 
            limit = 20,
            sort_by = 'created_at',
            sort_order = 'DESC'
        } = req.query;
        
        const offset = (page - 1) * limit;
        
        let query = `
            SELECT 
                p.*,
                d.full_name as suggested_by_name,
                a.full_name as assigned_admin_name
            FROM patients p
            LEFT JOIN donors d ON p.suggested_by = d.id
            LEFT JOIN admins a ON p.assigned_admin_id = a.id
            WHERE 1=1
        `;
        
        const params = [];
        
        if (search) {
            query += ' AND (p.full_name LIKE ? OR p.phone LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm);
        }
        
        if (city) {
            query += ' AND p.city = ?';
            params.push(city);
        }
        
        if (status) {
            query += ' AND p.status = ?';
            params.push(status);
        }
        
        if (priority_level) {
            query += ' AND p.priority_level = ?';
            params.push(priority_level);
        }
        
        if (suggested_by) {
            query += ' AND p.suggested_by = ?';
            params.push(suggested_by);
        }
        
        if (assigned_admin_id) {
            query += ' AND p.assigned_admin_id = ?';
            params.push(assigned_admin_id);
        }
        
        // التحقق من صحة عمود الترتيب
        const validSortColumns = ['full_name', 'city', 'priority_level', 'created_at', 'total_received'];
        const sortColumn = validSortColumns.includes(sort_by) ? sort_by : 'created_at';
        const sortDirection = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        
        query += ` ORDER BY 
            CASE priority_level 
                WHEN 'urgent' THEN 1
                WHEN 'high' THEN 2
                WHEN 'medium' THEN 3
                WHEN 'low' THEN 4
            END,
            ${sortColumn} ${sortDirection}
        `;
        
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));
        
        const patients = await db.query(query, params);
        
        // الحصول على العدد الإجمالي
        let countQuery = 'SELECT COUNT(*) as total FROM patients p WHERE 1=1';
        const countParams = [];
        
        if (search) {
            countQuery += ' AND (p.full_name LIKE ? OR p.phone LIKE ?)';
            const searchTerm = `%${search}%`;
            countParams.push(searchTerm, searchTerm);
        }
        
        if (city) {
            countQuery += ' AND p.city = ?';
            countParams.push(city);
        }
        
        if (status) {
            countQuery += ' AND p.status = ?';
            countParams.push(status);
        }
        
        if (priority_level) {
            countQuery += ' AND p.priority_level = ?';
            countParams.push(priority_level);
        }
        
        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult.total;
        
        res.json({
            success: true,
            data: patients,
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
        console.error('Get patients error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل بيانات المحتاجين' 
        });
    }
});

// الحصول على محتاج محدد
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const [patient] = await db.query(`
            SELECT 
                p.*,
                d.full_name as suggested_by_name,
                d.email as suggested_by_email,
                d.phone as suggested_by_phone,
                a.full_name as assigned_admin_name,
                a.email as assigned_admin_email
            FROM patients p
            LEFT JOIN donors d ON p.suggested_by = d.id
            LEFT JOIN admins a ON p.assigned_admin_id = a.id
            WHERE p.id = ?
        `, [id]);
        
        if (!patient) {
            return res.status(404).json({
                success: false,
                error: 'المحتاج غير موجود'
            });
        }
        
        // الحصول على تبرعات المحتاج
        const donations = await db.query(`
            SELECT 
                dn.*,
                dr.full_name as donor_name,
                dr.phone as donor_phone,
                a.full_name as admin_name
            FROM donations dn
            LEFT JOIN donors dr ON dn.donor_id = dr.id
            LEFT JOIN admins a ON dn.admin_id = a.id
            WHERE dn.patient_id = ?
            ORDER BY dn.donation_date DESC
            LIMIT 10
        `, [id]);
        
        res.json({
            success: true,
            data: {
                ...patient,
                donations
            }
        });
    } catch (error) {
        console.error('Get patient error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل بيانات المحتاج' 
        });
    }
});

// إضافة محتاج جديد
router.post('/', validatePatient, async (req, res) => {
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
            age,
            city,
            address,
            phone,
            family_members = 1,
            monthly_income = 0,
            situation,
            priority_level = 'medium',
            suggested_by,
            assigned_admin_id,
            notes
        } = req.body;
        
        // التحقق من وجود المتبرع المقترح (إذا تم تحديده)
        if (suggested_by) {
            const donor = await db.findOne('donors', { id: suggested_by });
            if (!donor) {
                return res.status(404).json({
                    success: false,
                    error: 'المتبرع المقترح غير موجود'
                });
            }
        }
        
        // التحقق من وجود المدير المكلف (إذا تم تحديده)
        if (assigned_admin_id) {
            const admin = await db.findOne('admins', { id: assigned_admin_id });
            if (!admin) {
                return res.status(404).json({
                    success: false,
                    error: 'المدير المكلف غير موجود'
                });
            }
        }
        
        const patientData = {
            full_name,
            age: age || null,
            city,
            address: address || null,
            phone: phone || null,
            family_members,
            monthly_income,
            situation,
            priority_level,
            suggested_by: suggested_by || null,
            assigned_admin_id: assigned_admin_id || req.user.id, // تعيين المدير الحالي إذا لم يتم التحديد
            status: 'pending',
            notes: notes || null,
            created_at: new Date(),
            updated_at: new Date()
        };
        
        const result = await db.insert('patients', patientData);
        
        res.status(201).json({
            success: true,
            message: 'تم إضافة المحتاج بنجاح',
            data: {
                id: result.id,
                ...patientData
            }
        });
    } catch (error) {
        console.error('Add patient error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في إضافة المحتاج' 
        });
    }
});

// تحديث بيانات المحتاج
router.put('/:id', validatePatient, async (req, res) => {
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
            age,
            city,
            address,
            phone,
            family_members,
            monthly_income,
            situation,
            priority_level,
            status,
            suggested_by,
            assigned_admin_id,
            notes
        } = req.body;
        
        // التحقق من وجود المحتاج
        const existingPatient = await db.findOne('patients', { id });
        if (!existingPatient) {
            return res.status(404).json({
                success: false,
                error: 'المحتاج غير موجود'
            });
        }
        
        const updateData = {
            full_name,
            age: age || existingPatient.age,
            city,
            address: address || existingPatient.address,
            phone: phone || existingPatient.phone,
            family_members: family_members || existingPatient.family_members,
            monthly_income: monthly_income || existingPatient.monthly_income,
            situation,
            priority_level: priority_level || existingPatient.priority_level,
            status: status || existingPatient.status,
            suggested_by: suggested_by || existingPatient.suggested_by,
            assigned_admin_id: assigned_admin_id || existingPatient.assigned_admin_id,
            notes: notes || existingPatient.notes,
            updated_at: new Date()
        };
        
        const result = await db.update('patients', updateData, { id });
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: 'فشل في تحديث بيانات المحتاج'
            });
        }
        
        res.json({
            success: true,
            message: 'تم تحديث بيانات المحتاج بنجاح',
            data: updateData
        });
    } catch (error) {
        console.error('Update patient error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحديث بيانات المحتاج' 
        });
    }
});

// تحديث حالة المحتاج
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
        
        const validStatuses = ['pending', 'active', 'helped', 'rejected'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'حالة غير صالحة'
            });
        }
        
        const result = await db.update(
            'patients', 
            { 
                status, 
                updated_at: new Date() 
            }, 
            { id }
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: 'المحتاج غير موجود'
            });
        }
        
        res.json({
            success: true,
            message: `تم تغيير حالة المحتاج إلى ${status}`
        });
    } catch (error) {
        console.error('Update patient status error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحديث حالة المحتاج' 
        });
    }
});

// تعيين محتاج لمدير
router.patch('/:id/assign', async (req, res) => {
    try {
        const { id } = req.params;
        const { admin_id } = req.body;
        
        if (!admin_id) {
            return res.status(400).json({
                success: false,
                error: 'معرف المدير مطلوب'
            });
        }
        
        // التحقق من وجود المدير
        const admin = await db.findOne('admins', { id: admin_id });
        if (!admin) {
            return res.status(404).json({
                success: false,
                error: 'المدير غير موجود'
            });
        }
        
        const result = await db.update(
            'patients', 
            { 
                assigned_admin_id: admin_id,
                updated_at: new Date() 
            }, 
            { id }
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: 'المحتاج غير موجود'
            });
        }
        
        res.json({
            success: true,
            message: 'تم تعيين المحتاج للمدير بنجاح'
        });
    } catch (error) {
        console.error('Assign patient error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تعيين المحتاج' 
        });
    }
});

// الحصول على تبرعات المحتاج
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
                dr.city as donor_city,
                a.full_name as admin_name
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            LEFT JOIN admins a ON d.admin_id = a.id
            WHERE d.patient_id = ?
            ORDER BY d.donation_date DESC
            LIMIT ? OFFSET ?
        `, [id, parseInt(limit), parseInt(offset)]);
        
        const [countResult] = await db.query(
            'SELECT COUNT(*) as total FROM donations WHERE patient_id = ?',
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
        console.error('Get patient donations error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل تبرعات المحتاج' 
        });
    }
});

// الحصول على إحصائيات المحتاجين
router.get('/stats/summary', async (req, res) => {
    try {
        const { city, status, priority_level } = req.query;
        
        let whereClause = 'WHERE 1=1';
        const params = [];
        
        if (city) {
            whereClause += ' AND city = ?';
            params.push(city);
        }
        
        if (status) {
            whereClause += ' AND status = ?';
            params.push(status);
        }
        
        if (priority_level) {
            whereClause += ' AND priority_level = ?';
            params.push(priority_level);
        }
        
        // إحصائيات عامة
        const [generalStats] = await db.query(`
            SELECT 
                COUNT(*) as total_patients,
                SUM(family_members) as total_family_members,
                AVG(monthly_income) as average_income,
                SUM(total_received) as total_amount_received,
                COUNT(CASE WHEN status = 'urgent' THEN 1 END) as urgent_count,
                COUNT(CASE WHEN status = 'helped' THEN 1 END) as helped_count
            FROM patients
            ${whereClause}
        `, params);
        
        // المحتاجين حسب المدينة
        const [cityStats] = await db.query(`
            SELECT 
                city,
                COUNT(*) as patient_count,
                SUM(total_received) as total_received,
                ROUND(AVG(monthly_income), 2) as average_income
            FROM patients
            ${whereClause}
            GROUP BY city
            ORDER BY patient_count DESC
        `, params);
        
        // المحتاجين حسب الحالة
        const [statusStats] = await db.query(`
            SELECT 
                status,
                COUNT(*) as patient_count,
                SUM(total_received) as total_received
            FROM patients
            ${whereClause}
            GROUP BY status
            ORDER BY patient_count DESC
        `, params);
        
        // المحتاجين حسب مستوى الأولوية
        const [priorityStats] = await db.query(`
            SELECT 
                priority_level,
                COUNT(*) as patient_count,
                SUM(total_received) as total_received
            FROM patients
            ${whereClause}
            GROUP BY priority_level
            ORDER BY 
                CASE priority_level 
                    WHEN 'urgent' THEN 1
                    WHEN 'high' THEN 2
                    WHEN 'medium' THEN 3
                    WHEN 'low' THEN 4
                END
        `, params);
        
        res.json({
            success: true,
            data: {
                general: generalStats[0] || {},
                by_city: cityStats,
                by_status: statusStats,
                by_priority: priorityStats
            }
        });
    } catch (error) {
        console.error('Get patient stats error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل إحصائيات المحتاجين' 
        });
    }
});

module.exports = router;
