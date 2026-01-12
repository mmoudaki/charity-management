const express = require('express');
const router = express.Router();
const db = require('../db');
const { body, validationResult } = require('express-validator');

// التحقق من صحة بيانات التبرع
const validateDonation = [
    body('donor_id').isInt().withMessage('معرف المتبرع مطلوب'),
    body('amount').isFloat({ min: 1 }).withMessage('المبلغ يجب أن يكون أكبر من 0'),
    body('donation_date').isISO8601().withMessage('تاريخ غير صالح'),
    body('donation_type').isIn(['cash', 'bank_transfer', 'online', 'other']).withMessage('نوع تبرع غير صالح'),
    body('payment_status').isIn(['pending', 'completed', 'failed']).withMessage('حالة دفع غير صالحة')
];

// الحصول على جميع التبرعات
router.get('/', async (req, res) => {
    try {
        const { 
            donor_id,
            patient_id,
            admin_id,
            month_year,
            payment_status,
            start_date,
            end_date,
            page = 1,
            limit = 20,
            sort_by = 'donation_date',
            sort_order = 'DESC'
        } = req.query;
        
        const offset = (page - 1) * limit;
        
        let query = `
            SELECT 
                d.*,
                dr.full_name as donor_name,
                dr.phone as donor_phone,
                dr.city as donor_city,
                p.full_name as patient_name,
                p.city as patient_city,
                a.full_name as admin_name
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            LEFT JOIN patients p ON d.patient_id = p.id
            LEFT JOIN admins a ON d.admin_id = a.id
            WHERE 1=1
        `;
        
        const params = [];
        
        if (donor_id) {
            query += ' AND d.donor_id = ?';
            params.push(donor_id);
        }
        
        if (patient_id) {
            query += ' AND d.patient_id = ?';
            params.push(patient_id);
        }
        
        if (admin_id) {
            query += ' AND d.admin_id = ?';
            params.push(admin_id);
        }
        
        if (month_year) {
            query += ' AND d.month_year = ?';
            params.push(month_year);
        }
        
        if (payment_status) {
            query += ' AND d.payment_status = ?';
            params.push(payment_status);
        }
        
        if (start_date && end_date) {
            query += ' AND d.donation_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        } else if (start_date) {
            query += ' AND d.donation_date >= ?';
            params.push(start_date);
        } else if (end_date) {
            query += ' AND d.donation_date <= ?';
            params.push(end_date);
        }
        
        // التحقق من صحة عمود الترتيب
        const validSortColumns = ['donation_date', 'amount', 'created_at'];
        const sortColumn = validSortColumns.includes(sort_by) ? sort_by : 'donation_date';
        const sortDirection = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        
        query += ` ORDER BY d.${sortColumn} ${sortDirection}`;
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));
        
        const donations = await db.query(query, params);
        
        // الحصول على العدد الإجمالي
        let countQuery = `
            SELECT COUNT(*) as total 
            FROM donations d
            WHERE 1=1
        `;
        const countParams = [];
        
        if (donor_id) {
            countQuery += ' AND d.donor_id = ?';
            countParams.push(donor_id);
        }
        
        if (patient_id) {
            countQuery += ' AND d.patient_id = ?';
            countParams.push(patient_id);
        }
        
        if (month_year) {
            countQuery += ' AND d.month_year = ?';
            countParams.push(month_year);
        }
        
        if (payment_status) {
            countQuery += ' AND d.payment_status = ?';
            countParams.push(payment_status);
        }
        
        if (start_date && end_date) {
            countQuery += ' AND d.donation_date BETWEEN ? AND ?';
            countParams.push(start_date, end_date);
        }
        
        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult.total;
        
        // حساب الإجماليات
        const [totals] = await db.query(`
            SELECT 
                COUNT(*) as count,
                SUM(amount) as total_amount,
                AVG(amount) as average_amount
            FROM donations
            WHERE 1=1
            ${donor_id ? 'AND donor_id = ?' : ''}
            ${patient_id ? 'AND patient_id = ?' : ''}
            ${month_year ? 'AND month_year = ?' : ''}
            ${payment_status ? 'AND payment_status = ?' : ''}
            ${start_date && end_date ? 'AND donation_date BETWEEN ? AND ?' : ''}
        `, params.slice(0, -2));
        
        res.json({
            success: true,
            data: donations,
            totals: totals || {},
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
        console.error('Get donations error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل التبرعات' 
        });
    }
});

// الحصول على تبرع محدد
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const [donation] = await db.query(`
            SELECT 
                d.*,
                dr.full_name as donor_name,
                dr.email as donor_email,
                dr.phone as donor_phone,
                dr.city as donor_city,
                p.full_name as patient_name,
                p.phone as patient_phone,
                p.city as patient_city,
                a.full_name as admin_name,
                a.email as admin_email
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            LEFT JOIN patients p ON d.patient_id = p.id
            LEFT JOIN admins a ON d.admin_id = a.id
            WHERE d.id = ?
        `, [id]);
        
        if (!donation) {
            return res.status(404).json({
                success: false,
                error: 'التبـرع غير موجود'
            });
        }
        
        res.json({
            success: true,
            data: donation
        });
    } catch (error) {
        console.error('Get donation error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل بيانات التبرع' 
        });
    }
});

// إضافة تبرع جديد
router.post('/', validateDonation, async (req, res) => {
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
            donor_id,
            patient_id,
            amount,
            donation_date,
            month_year,
            donation_type = 'cash',
            payment_status = 'pending',
            receipt_number,
            notes,
            is_monthly = false,
            is_manual = true
        } = req.body;
        
        // التحقق من وجود المتبرع
        const donor = await db.findOne('donors', { id: donor_id });
        if (!donor) {
            return res.status(404).json({
                success: false,
                error: 'المتبرع غير موجود'
            });
        }
        
        // التحقق من وجود المحتاج (إذا تم تحديده)
        if (patient_id) {
            const patient = await db.findOne('patients', { id: patient_id });
            if (!patient) {
                return res.status(404).json({
                    success: false,
                    error: 'المحتاج غير موجود'
                });
            }
        }
        
        // توليد month_year إذا لم يتم توفيره
        const donationMonthYear = month_year || 
            new Date(donation_date).toISOString().slice(0, 7);
        
        // توليد رقم الإيصال إذا لم يتم توفيره
        const receiptNumber = receipt_number || 
            `RCPT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // التحقق من عدم تكرار رقم الإيصال
        if (receipt_number) {
            const existingReceipt = await db.findOne('donations', { receipt_number });
            if (existingReceipt) {
                return res.status(400).json({
                    success: false,
                    error: 'رقم الإيصال مسجل مسبقاً'
                });
            }
        }
        
        const donationData = {
            donor_id,
            patient_id: patient_id || null,
            admin_id: req.user.id,
            amount,
            donation_date,
            month_year: donationMonthYear,
            donation_type,
            payment_status,
            receipt_number: receiptNumber,
            notes: notes || null,
            is_monthly: is_monthly ? 1 : 0,
            is_manual: is_manual ? 1 : 0,
            created_at: new Date(),
            updated_at: new Date()
        };
        
        const result = await db.transaction(async (connection) => {
            // إضافة التبرع
            const [donationResult] = await connection.execute(
                `INSERT INTO donations 
                (donor_id, patient_id, admin_id, amount, donation_date, month_year, 
                 donation_type, payment_status, receipt_number, notes, is_monthly, is_manual) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    donationData.donor_id,
                    donationData.patient_id,
                    donationData.admin_id,
                    donationData.amount,
                    donationData.donation_date,
                    donationData.month_year,
                    donationData.donation_type,
                    donationData.payment_status,
                    donationData.receipt_number,
                    donationData.notes,
                    donationData.is_monthly,
                    donationData.is_manual
                ]
            );
            
            const donationId = donationResult.insertId;
            
            // تحديث إحصائيات المتبرع
            await connection.execute(
                `UPDATE donors 
                SET total_donations = total_donations + ?,
                    last_donation_date = ?
                WHERE id = ?`,
                [amount, donation_date, donor_id]
            );
            
            // تحديث إحصائيات المحتاج (إذا تم تحديده)
            if (patient_id) {
                await connection.execute(
                    `UPDATE patients 
                    SET total_received = total_received + ?
                    WHERE id = ?`,
                    [amount, patient_id]
                );
            }
            
            // إذا كان تبرعاً شهرياً، تحديث سجل التبرعات الشهرية
            if (is_monthly) {
                await connection.execute(
                    `INSERT INTO monthly_donation_logs 
                    (donor_id, month_year, expected_amount, actual_amount, payment_date, status)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON DUPLICATE KEY UPDATE 
                    actual_amount = VALUES(actual_amount),
                    payment_date = VALUES(payment_date),
                    status = 'paid'`,
                    [
                        donor_id,
                        donationMonthYear,
                        donor.monthly_donation,
                        amount,
                        payment_status === 'completed' ? donation_date : null,
                        payment_status === 'completed' ? 'paid' : 'pending'
                    ]
                );
                
                // تحديث تاريخ التبرع القادم للمتبرع
                if (payment_status === 'completed') {
                    const nextDate = new Date(donation_date);
                    nextDate.setMonth(nextDate.getMonth() + 1);
                    
                    await connection.execute(
                        `UPDATE donors 
                        SET next_donation_date = ?
                        WHERE id = ?`,
                        [nextDate.toISOString().slice(0, 10), donor_id]
                    );
                }
            }
            
            return donationId;
        });
        
        res.status(201).json({
            success: true,
            message: 'تم إضافة التبرع بنجاح',
            data: {
                id: result,
                ...donationData
            }
        });
    } catch (error) {
        console.error('Add donation error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في إضافة التبرع' 
        });
    }
});

// تحديث حالة التبرع
router.patch('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { payment_status, receipt_number, notes } = req.body;
        
        if (!payment_status) {
            return res.status(400).json({
                success: false,
                error: 'حالة الدفع مطلوبة'
            });
        }
        
        const validStatuses = ['pending', 'completed', 'failed'];
        if (!validStatuses.includes(payment_status)) {
            return res.status(400).json({
                success: false,
                error: 'حالة دفع غير صالحة'
            });
        }
        
        // التحقق من وجود التبرع
        const donation = await db.findOne('donations', { id });
        if (!donation) {
            return res.status(404).json({
                success: false,
                error: 'التبـرع غير موجود'
            });
        }
        
        await db.transaction(async (connection) => {
            // تحديث حالة التبرع
            await connection.execute(
                `UPDATE donations 
                SET payment_status = ?, 
                    receipt_number = COALESCE(?, receipt_number),
                    notes = COALESCE(?, notes),
                    updated_at = ?
                WHERE id = ?`,
                [payment_status, receipt_number, notes, new Date(), id]
            );
            
            // إذا تم استكمال الدفع، تحديث التواريخ
            if (payment_status === 'completed' && donation.payment_status !== 'completed') {
                // تحديث تاريخ التبرع الأخير للمتبرع
                await connection.execute(
                    `UPDATE donors 
                    SET last_donation_date = ?,
                        next_donation_date = DATE_ADD(?, INTERVAL 1 MONTH)
                    WHERE id = ?`,
                    [donation.donation_date, donation.donation_date, donation.donor_id]
                );
                
                // تحديث سجل التبرعات الشهرية
                if (donation.is_monthly) {
                    await connection.execute(
                        `UPDATE monthly_donation_logs 
                        SET actual_amount = ?,
                            payment_date = ?,
                            status = 'paid'
                        WHERE donor_id = ? AND month_year = ?`,
                        [donation.amount, donation.donation_date, donation.donor_id, donation.month_year]
                    );
                }
            }
        });
        
        res.json({
            success: true,
            message: 'تم تحديث حالة التبرع بنجاح'
        });
    } catch (error) {
        console.error('Update donation status error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحديث حالة التبرع' 
        });
    }
});

// معالجة التبرعات الشهرية
router.post('/process-monthly', async (req, res) => {
    try {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const previousMonth = new Date();
        previousMonth.setMonth(previousMonth.getMonth() - 1);
        const previousMonthStr = previousMonth.toISOString().slice(0, 7);
        
        const result = await db.transaction(async (connection) => {
            // البحث عن المتبرعين النشطين مع تبرعات شهرية ولم يسددوا لهذا الشهر
            const [monthlyDonors] = await connection.execute(`
                SELECT d.* 
                FROM donors d
                LEFT JOIN donations dn ON d.id = dn.donor_id AND dn.month_year = ?
                WHERE d.donation_status = 'active' 
                AND d.monthly_donation > 0
                AND d.status = 'active'
                AND dn.id IS NULL
                AND (d.last_donation_date IS NULL OR DATE_FORMAT(d.last_donation_date, '%Y-%m') != ?)
            `, [currentMonth, currentMonth]);
            
            const processed = [];
            
            for (const donor of monthlyDonors) {
                // إنشاء تبرع شهري جديد
                const [donationResult] = await connection.execute(
                    `INSERT INTO donations 
                    (donor_id, admin_id, amount, donation_date, month_year, 
                     donation_type, payment_status, is_monthly, is_manual) 
                    VALUES (?, ?, ?, CURDATE(), ?, 'bank_transfer', 'pending', TRUE, FALSE)`,
                    [donor.id, req.user.id, donor.monthly_donation, currentMonth]
                );
                
                // تحديث سجل التبرعات الشهرية
                await connection.execute(
                    `INSERT INTO monthly_donation_logs 
                    (donor_id, month_year, expected_amount, status)
                    VALUES (?, ?, ?, 'pending')
                    ON DUPLICATE KEY UPDATE 
                    expected_amount = VALUES(expected_amount)`,
                    [donor.id, currentMonth, donor.monthly_donation]
                );
                
                processed.push({
                    donor_id: donor.id,
                    donor_name: donor.full_name,
                    amount: donor.monthly_donation,
                    donation_id: donationResult.insertId
                });
            }
            
            return processed;
        });
        
        res.json({
            success: true,
            message: 'تم معالجة التبرعات الشهرية',
            data: {
                processed_count: result.length,
                processed: result
            }
        });
    } catch (error) {
        console.error('Process monthly donations error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في معالجة التبرعات الشهرية' 
        });
    }
});

// الحصول على إحصائيات التبرعات
router.get('/stats/summary', async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        
        let dateFilter = '';
        const params = [];
        
        if (start_date && end_date) {
            dateFilter = 'WHERE donation_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        }
        
        // إحصائيات عامة
        const [generalStats] = await db.query(`
            SELECT 
                COUNT(*) as total_donations,
                SUM(amount) as total_amount,
                AVG(amount) as average_amount,
                MIN(amount) as min_amount,
                MAX(amount) as max_amount,
                COUNT(DISTINCT donor_id) as unique_donors,
                COUNT(DISTINCT patient_id) as unique_patients
            FROM donations
            ${dateFilter}
        `, params);
        
        // التبرعات حسب النوع
        const [typeStats] = await db.query(`
            SELECT 
                donation_type,
                COUNT(*) as count,
                SUM(amount) as total_amount,
                ROUND((COUNT(*) * 100.0 / (SELECT COUNT(*) FROM donations ${dateFilter})), 2) as percentage
            FROM donations
            ${dateFilter}
            GROUP BY donation_type
            ORDER BY total_amount DESC
        `, params);
        
        // التبرعات حسب الحالة
        const [statusStats] = await db.query(`
            SELECT 
                payment_status,
                COUNT(*) as count,
                SUM(amount) as total_amount
            FROM donations
            ${dateFilter}
            GROUP BY payment_status
            ORDER BY total_amount DESC
        `, params);
        
        // التبرعات حسب الشهر
        const [monthlyStats] = await db.query(`
            SELECT 
                month_year,
                COUNT(*) as donation_count,
                SUM(amount) as total_amount
            FROM donations
            WHERE month_year >= DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 6 MONTH), '%Y-%m')
            GROUP BY month_year
            ORDER BY month_year DESC
        `);
        
        res.json({
            success: true,
            data: {
                general: generalStats[0] || {},
                by_type: typeStats,
                by_status: statusStats,
                monthly: monthlyStats
            }
        });
    } catch (error) {
        console.error('Get donation stats error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل إحصائيات التبرعات' 
        });
    }
});

module.exports = router;
