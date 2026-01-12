const express = require('express');
const router = express.Router();
const db = require('../db');

// الحصول على تقرير إحصائي شامل
router.get('/summary', async (req, res) => {
    try {
        const { start_date, end_date, city, donor_type } = req.query;
        
        let whereClause = 'WHERE 1=1';
        const params = [];
        
        if (start_date && end_date) {
            whereClause += ' AND d.donation_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        }
        
        if (city) {
            whereClause += ' AND dr.city = ?';
            params.push(city);
        }
        
        if (donor_type) {
            whereClause += ' AND dr.donor_type = ?';
            params.push(donor_type);
        }
        
        // إحصائيات عامة
        const [generalStats] = await db.query(`
            SELECT 
                COUNT(DISTINCT d.id) as total_donations,
                COALESCE(SUM(d.amount), 0) as total_amount,
                COUNT(DISTINCT dr.id) as total_donors,
                COUNT(DISTINCT p.id) as total_patients,
                AVG(d.amount) as average_donation,
                MIN(d.amount) as min_donation,
                MAX(d.amount) as max_donation
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            LEFT JOIN patients p ON d.patient_id = p.id
            ${whereClause}
        `, params);
        
        // التبرعات حسب النوع
        const [typeStats] = await db.query(`
            SELECT 
                d.donation_type,
                COUNT(*) as count,
                SUM(d.amount) as total_amount,
                ROUND((COUNT(*) * 100.0 / (SELECT COUNT(*) FROM donations d2 ${whereClause.replace(/dr\./g, 'd2.')})), 2) as percentage
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            ${whereClause}
            GROUP BY d.donation_type
            ORDER BY total_amount DESC
        `, params);
        
        // التبرعات حسب المدينة
        const [cityStats] = await db.query(`
            SELECT 
                dr.city,
                COUNT(DISTINCT d.id) as donation_count,
                COUNT(DISTINCT dr.id) as donor_count,
                SUM(d.amount) as total_amount,
                ROUND(AVG(d.amount), 2) as average_amount
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            WHERE dr.city IS NOT NULL
            ${start_date && end_date ? 'AND d.donation_date BETWEEN ? AND ?' : ''}
            GROUP BY dr.city
            ORDER BY total_amount DESC
            LIMIT 10
        `, start_date && end_date ? [start_date, end_date] : []);
        
        // المتبرعين الأكثر نشاطاً
        const [topDonors] = await db.query(`
            SELECT 
                dr.id,
                dr.full_name,
                dr.city,
                dr.donor_type,
                COUNT(d.id) as donation_count,
                SUM(d.amount) as total_amount,
                MAX(d.donation_date) as last_donation
            FROM donors dr
            LEFT JOIN donations d ON dr.id = d.donor_id
            WHERE dr.status = 'active'
            ${start_date && end_date ? 'AND d.donation_date BETWEEN ? AND ?' : ''}
            GROUP BY dr.id
            ORDER BY total_amount DESC
            LIMIT 10
        `, start_date && end_date ? [start_date, end_date] : []);
        
        // المحتاجين الأكثر حصولاً على مساعدة
        const [topPatients] = await db.query(`
            SELECT 
                p.id,
                p.full_name,
                p.city,
                p.priority_level,
                COUNT(d.id) as donation_count,
                SUM(d.amount) as total_received,
                p.family_members,
                p.monthly_income
            FROM patients p
            LEFT JOIN donations d ON p.id = d.patient_id
            WHERE p.status IN ('active', 'helped')
            ${start_date && end_date ? 'AND d.donation_date BETWEEN ? AND ?' : ''}
            GROUP BY p.id
            ORDER BY total_received DESC
            LIMIT 10
        `, start_date && end_date ? [start_date, end_date] : []);
        
        // التبرعات الشهرية
        const [monthlyStats] = await db.query(`
            SELECT 
                d.month_year,
                COUNT(DISTINCT d.id) as donation_count,
                COUNT(DISTINCT dr.id) as donor_count,
                SUM(d.amount) as total_amount,
                ROUND(AVG(d.amount), 2) as average_amount
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            WHERE d.month_year >= DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 12 MONTH), '%Y-%m')
            ${start_date && end_date ? 'AND d.donation_date BETWEEN ? AND ?' : ''}
            GROUP BY d.month_year
            ORDER BY d.month_year DESC
        `, start_date && end_date ? [start_date, end_date] : []);
        
        // التبرعات المتأخرة
        const [overdueStats] = await db.query(`
            SELECT 
                COUNT(*) as overdue_count,
                SUM(monthly_donation) as expected_amount,
                AVG(DATEDIFF(CURDATE(), COALESCE(last_donation_date, created_at))) as average_days_overdue
            FROM donors
            WHERE donation_status = 'active' 
            AND monthly_donation > 0
            AND (next_donation_date IS NULL OR next_donation_date < CURDATE())
            AND status = 'active'
        `);
        
        res.json({
            success: true,
            data: {
                general: generalStats[0] || {},
                by_type: typeStats,
                by_city: cityStats,
                top_donors: topDonors,
                top_patients: topPatients,
                monthly: monthlyStats,
                overdue: overdueStats[0] || {}
            }
        });
    } catch (error) {
        console.error('Get summary report error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل التقرير الإحصائي' 
        });
    }
});

// تقرير التبرعات الشهرية
router.get('/monthly', async (req, res) => {
    try {
        const { year, month, donor_id } = req.query;
        
        let whereClause = 'WHERE 1=1';
        const params = [];
        
        if (year && month) {
            whereClause += ' AND d.month_year = ?';
            params.push(`${year}-${month.padStart(2, '0')}`);
        } else if (year) {
            whereClause += ' AND YEAR(d.donation_date) = ?';
            params.push(year);
        }
        
        if (donor_id) {
            whereClause += ' AND d.donor_id = ?';
            params.push(donor_id);
        }
        
        // تفاصيل التبرعات الشهرية
        const [monthlyDetails] = await db.query(`
            SELECT 
                d.*,
                dr.full_name as donor_name,
                dr.phone as donor_phone,
                dr.city as donor_city,
                dr.monthly_donation,
                p.full_name as patient_name,
                p.city as patient_city,
                a.full_name as admin_name,
                m.expected_amount,
                m.actual_amount,
                m.status as monthly_status
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            LEFT JOIN patients p ON d.patient_id = p.id
            LEFT JOIN admins a ON d.admin_id = a.id
            LEFT JOIN monthly_donation_logs m ON d.donor_id = m.donor_id AND d.month_year = m.month_year
            ${whereClause}
            ORDER BY d.donation_date DESC
        `, params);
        
        // إحصائيات الشهر
        const [monthlyStats] = await db.query(`
            SELECT 
                d.month_year,
                COUNT(DISTINCT d.id) as total_donations,
                COUNT(DISTINCT d.donor_id) as total_donors,
                SUM(d.amount) as total_amount,
                AVG(d.amount) as average_amount,
                COUNT(CASE WHEN d.payment_status = 'completed' THEN 1 END) as completed_count,
                SUM(CASE WHEN d.payment_status = 'completed' THEN d.amount ELSE 0 END) as completed_amount,
                COUNT(CASE WHEN d.payment_status = 'pending' THEN 1 END) as pending_count,
                SUM(CASE WHEN d.payment_status = 'pending' THEN d.amount ELSE 0 END) as pending_amount
            FROM donations d
            ${whereClause}
            GROUP BY d.month_year
        `, params);
        
        // المتبرعين الذين لم يسددوا لهذا الشهر
        const [overdueDonors] = await db.query(`
            SELECT 
                dr.*,
                m.expected_amount,
                m.status as monthly_status,
                DATEDIFF(CURDATE(), COALESCE(dr.last_donation_date, dr.created_at)) as days_since_last_donation
            FROM donors dr
            LEFT JOIN monthly_donation_logs m ON dr.id = m.donor_id AND m.month_year = ?
            LEFT JOIN donations d ON dr.id = d.donor_id AND d.month_year = ?
            WHERE dr.donation_status = 'active'
            AND dr.monthly_donation > 0
            AND dr.status = 'active'
            AND d.id IS NULL
            AND (m.status IS NULL OR m.status = 'pending')
            ORDER BY days_since_last_donation DESC
        `, params[0] || new Date().toISOString().slice(0, 7), params[0] || new Date().toISOString().slice(0, 7));
        
        res.json({
            success: true,
            data: {
                details: monthlyDetails,
                stats: monthlyStats[0] || {},
                overdue_donors: overdueDonors
            }
        });
    } catch (error) {
        console.error('Get monthly report error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل تقرير التبرعات الشهرية' 
        });
    }
});

// تقرير المتبرعين
router.get('/donors', async (req, res) => {
    try {
        const { 
            city, 
            donor_type, 
            donation_status,
            has_monthly_donation,
            start_date,
            end_date
        } = req.query;
        
        let whereClause = 'WHERE dr.status = "active"';
        const params = [];
        
        if (city) {
            whereClause += ' AND dr.city = ?';
            params.push(city);
        }
        
        if (donor_type) {
            whereClause += ' AND dr.donor_type = ?';
            params.push(donor_type);
        }
        
        if (donation_status) {
            whereClause += ' AND dr.donation_status = ?';
            params.push(donation_status);
        }
        
        if (has_monthly_donation === 'true') {
            whereClause += ' AND dr.monthly_donation > 0';
        }
        
        let dateFilter = '';
        if (start_date && end_date) {
            dateFilter = 'AND d.donation_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        }
        
        // تقرير تفصيلي عن المتبرعين
        const [donorsReport] = await db.query(`
            SELECT 
                dr.id,
                dr.full_name,
                dr.email,
                dr.phone,
                dr.city,
                dr.donor_type,
                dr.monthly_donation,
                dr.donation_status,
                dr.total_donations,
                dr.last_donation_date,
                dr.next_donation_date,
                dr.created_at,
                COUNT(d.id) as total_donation_count,
                COALESCE(SUM(d.amount), 0) as total_donation_amount,
                MAX(d.donation_date) as last_donation,
                MIN(d.donation_date) as first_donation,
                CASE 
                    WHEN dr.monthly_donation > 0 AND dr.donation_status = 'active' AND dr.next_donation_date < CURDATE() THEN 'متأخر'
                    WHEN dr.monthly_donation > 0 AND dr.donation_status = 'active' THEN 'نشط'
                    WHEN dr.donation_status = 'paused' THEN 'متوقف'
                    WHEN dr.donation_status = 'cancelled' THEN 'ملغى'
                    ELSE 'غير نشط'
                END as current_status
            FROM donors dr
            LEFT JOIN donations d ON dr.id = d.donor_id ${dateFilter}
            ${whereClause}
            GROUP BY dr.id
            ORDER BY dr.total_donations DESC
        `, params);
        
        // إحصائيات المتبرعين
        const [donorsStats] = await db.query(`
            SELECT 
                COUNT(*) as total_donors,
                COUNT(CASE WHEN monthly_donation > 0 THEN 1 END) as monthly_donors,
                COUNT(CASE WHEN donation_status = 'active' THEN 1 END) as active_donors,
                COUNT(CASE WHEN donation_status = 'paused' THEN 1 END) as paused_donors,
                COUNT(CASE WHEN donation_status = 'cancelled' THEN 1 END) as cancelled_donors,
                SUM(monthly_donation) as total_monthly_expected,
                SUM(total_donations) as total_donated_amount,
                AVG(total_donations) as average_donated_amount,
                MIN(total_donations) as min_donated_amount,
                MAX(total_donations) as max_donated_amount
            FROM donors
            ${whereClause}
        `, params.slice(0, -2)); // إزالة معاملات التاريخ
        
        res.json({
            success: true,
            data: {
                donors: donorsReport,
                stats: donorsStats[0] || {}
            }
        });
    } catch (error) {
        console.error('Get donors report error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل تقرير المتبرعين' 
        });
    }
});

// تقرير المحتاجين
router.get('/patients', async (req, res) => {
    try {
        const { 
            city, 
            status, 
            priority_level,
            has_donations,
            start_date,
            end_date
        } = req.query;
        
        let whereClause = 'WHERE 1=1';
        const params = [];
        
        if (city) {
            whereClause += ' AND p.city = ?';
            params.push(city);
        }
        
        if (status) {
            whereClause += ' AND p.status = ?';
            params.push(status);
        }
        
        if (priority_level) {
            whereClause += ' AND p.priority_level = ?';
            params.push(priority_level);
        }
        
        let dateFilter = '';
        if (start_date && end_date) {
            dateFilter = 'AND d.donation_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        }
        
        // تقرير تفصيلي عن المحتاجين
        const [patientsReport] = await db.query(`
            SELECT 
                p.id,
                p.full_name,
                p.age,
                p.city,
                p.phone,
                p.family_members,
                p.monthly_income,
                p.situation,
                p.priority_level,
                p.status,
                p.total_received,
                p.created_at,
                d.full_name as suggested_by_name,
                a.full_name as assigned_admin_name,
                COUNT(dn.id) as total_donation_count,
                MAX(dn.donation_date) as last_donation_date,
                MIN(dn.donation_date) as first_donation_date,
                CASE 
                    WHEN p.priority_level = 'urgent' THEN 'عاجل'
                    WHEN p.priority_level = 'high' THEN 'مرتفع'
                    WHEN p.priority_level = 'medium' THEN 'متوسط'
                    ELSE 'منخفض'
                END as priority_text,
                CASE 
                    WHEN p.status = 'pending' THEN 'قيد المراجعة'
                    WHEN p.status = 'active' THEN 'نشط'
                    WHEN p.status = 'helped' THEN 'تم المساعدة'
                    ELSE 'مرفوض'
                END as status_text
            FROM patients p
            LEFT JOIN donors d ON p.suggested_by = d.id
            LEFT JOIN admins a ON p.assigned_admin_id = a.id
            LEFT JOIN donations dn ON p.id = dn.patient_id ${dateFilter}
            ${whereClause}
            GROUP BY p.id
            ORDER BY 
                CASE p.priority_level 
                    WHEN 'urgent' THEN 1
                    WHEN 'high' THEN 2
                    WHEN 'medium' THEN 3
                    WHEN 'low' THEN 4
                END,
                p.total_received DESC
        `, params);
        
        // إحصائيات المحتاجين
        const [patientsStats] = await db.query(`
            SELECT 
                COUNT(*) as total_patients,
                COUNT(CASE WHEN priority_level = 'urgent' THEN 1 END) as urgent_patients,
                COUNT(CASE WHEN priority_level = 'high' THEN 1 END) as high_patients,
                COUNT(CASE WHEN priority_level = 'medium' THEN 1 END) as medium_patients,
                COUNT(CASE WHEN priority_level = 'low' THEN 1 END) as low_patients,
[O                COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_patients,
                COUNT(CASE WHEN status = 'active' THEN 1 END) as active_patients,
                COUNT(CASE WHEN status = 'helped' THEN 1 END) as helped_patients,
                COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_patients,
                SUM(family_members) as total_family_members,
                AVG(monthly_income) as average_monthly_income,
                SUM(total_received) as total_amount_received,
                AVG(total_received) as average_amount_received
            FROM patients
            ${whereClause}
        `, params.slice(0, -2)); // إزالة معاملات التاريخ
        
        res.json({
            success: true,
            data: {
                patients: patientsReport,
                stats: patientsStats[0] || {}
            }
        });
    } catch (error) {
        console.error('Get patients report error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل تقرير المحتاجين' 
        });
    }
});

// تقرير مالي
router.get('/financial', async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        
        let whereClause = '';
        const params = [];
        
        if (start_date && end_date) {
            whereClause = 'WHERE donation_date BETWEEN ? AND ?';
[I            params.push(start_date, end_date);
        }
        
        // التبرعات حسب الشهر
        const [monthlyFinancial] = await db.query(`
            SELECT 
                month_year,
                COUNT(*) as donation_count,
                SUM(amount) as total_amount,
                COUNT(CASE WHEN payment_status = 'completed' THEN 1 END) as completed_count,
                SUM(CASE WHEN payment_status = 'completed' THEN amount ELSE 0 END) as completed_amount,
                COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as pending_count,
                SUM(CASE WHEN payment_status = 'pending' THEN amount ELSE 0 END) as pending_amount,
                COUNT(CASE WHEN payment_status = 'failed' THEN 1 END) as failed_count,
                SUM(CASE WHEN payment_status = 'failed' THEN amount ELSE 0 END) as failed_amount
            FROM donations
            ${whereClause}
            GROUP BY month_year
            ORDER BY month_year DESC
            LIMIT 12
        `, params);
        
        // التبرعات حسب اليوم (آخر 30 يوم)
        const [dailyFinancial] = await db.query(`
            SELECT 
                DATE(donation_date) as donation_day,
                COUNT(*) as donation_count,
                SUM(amount) as total_amount
            FROM donations
            WHERE donation_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            ${start_date && end_date ? 'AND donation_date BETWEEN ? AND ?' : ''}
            GROUP BY DATE(donation_date)
            ORDER BY donation_day DESC
        `, start_date && end_date ? [start_date, end_date] : []);
        
        // المتبرعون حسب المبلغ
        const [donorsByAmount] = await db.query(`
            SELECT 
                dr.id,
                dr.full_name,
                dr.donor_type,
                dr.city,
                COUNT(d.id) as donation_count,
                SUM(d.amount) as total_amount,
                ROUND(SUM(d.amount) * 100.0 / (SELECT SUM(amount) FROM donations ${whereClause}), 2) as percentage
            FROM donors dr
            LEFT JOIN donations d ON dr.id = d.donor_id ${whereClause}
            WHERE dr.status = 'active'
            GROUP BY dr.id
            HAVING total_amount > 0
            ORDER BY total_amount DESC
            LIMIT 20
        `, params);
        
        // المحتاجون حسب المبلغ المستلم
        const [patientsByAmount] = await db.query(`
            SELECT 
                p.id,
                p.full_name,
                p.city,
                p.priority_level,
                COUNT(d.id) as donation_count,
                SUM(d.amount) as total_received,
                ROUND(SUM(d.amount) * 100.0 / (SELECT SUM(amount) FROM donations ${whereClause} AND patient_id IS NOT NULL), 2) as percentage
            FROM patients p
            LEFT JOIN donations d ON p.id = d.patient_id ${whereClause}
            WHERE p.status IN ('active', 'helped')
            GROUP BY p.id
[O            HAVING total_received > 0
            ORDER BY total_received DESC
            LIMIT 20
        `, params);
        
        // التبرعات المتوقعة الشهرية
        const [expectedMonthly] = await db.query(`
            SELECT 
                SUM(monthly_donation) as total_expected,
                COUNT(*) as donor_count
            FROM donors
            WHERE donation_status = 'active'
            AND monthly_donation > 0
            AND status = 'active'
        `);
        
        res.json({
            success: true,
            data: {
                monthly: monthlyFinancial,
                daily: dailyFinancial,
                top_donors: donorsByAmount,
                top_patients: patientsByAmount,
                expected_monthly: expectedMonthly[0] || {}
            }
        });
    } catch (error) {
        console.error('Get financial report error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تحميل التقرير المالي' 
        });
    }
});

// تصدير البيانات
router.get('/export/:type', async (req, res) => {
    try {
        const { type } = req.params;
        const { format = 'json', start_date, end_date } = req.query;
        
        let data;
        let filename;
        
        switch (type) {
            case 'donations':
                let whereClause = '';
                const params = [];
                
                if (start_date && end_date) {
                    whereClause = 'WHERE d.donation_date BETWEEN ? AND ?';
                    params.push(start_date, end_date);
                }
                
                data = await db.query(`
                    SELECT 
                        d.id,
                        d.amount,
                        d.donation_date,
                        d.month_year,
                        d.donation_type,
                        d.payment_status,
                        d.receipt_number,
                        d.is_monthly,
                        d.is_manual,
                        d.created_at,
                        dr.full_name as donor_name,
                        dr.email as donor_email,
                        dr.phone as donor_phone,
                        dr.city as donor_city,
                        p.full_name as patient_name,
                        p.city as patient_city,
                        a.full_name as admin_name
                    FROM donations d
                    LEFT JOIN donors dr ON d.donor_id = dr.id
                    LEFT JOIN patients p ON d.patient_id = p.id
                    LEFT JOIN admins a ON d.admin_id = a.id
                    ${whereClause}
                    ORDER BY d.donation_date DESC
                `, params);
                
                filename = `donations_${start_date || 'all'}_${end_date || 'all'}`;
                break;
                
            case 'donors':
                data = await db.query(`
                    SELECT 
                        id,
                        full_name,
                        email,
                        phone,
                        city,
                        address,
                        donor_type,
                        monthly_donation,
                        donation_status,
                        total_donations,
                        last_donation_date,
                        next_donation_date,
                        status,
                        created_at
                    FROM donors
                    ORDER BY created_at DESC
                `);
                
                filename = 'donors_all';
                break;
                
            case 'patients':
                data = await db.query(`
                    SELECT 
                        p.id,
                        p.full_name,
                        p.age,
                        p.city,
                        p.phone,
                        p.family_members,
                        p.monthly_income,
                        p.situation,
                        p.priority_level,
                        p.status,
                        p.total_received,
                        p.created_at,
                        d.full_name as suggested_by_name,
                        a.full_name as assigned_admin_name
                    FROM patients p
                    LEFT JOIN donors d ON p.suggested_by = d.id
                    LEFT JOIN admins a ON p.assigned_admin_id = a.id
                    ORDER BY p.created_at DESC
                `);
                
                filename = 'patients_all';
                break;
                
            default:
                return res.status(400).json({
                    success: false,
                    error: 'نوع التصدير غير مدعوم'
                });
        }
        
        if (format === 'csv') {
            // تحويل البيانات إلى CSV
            const csvData = convertToCSV(data);
            
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
            return res.send(csvData);
        } else {
            // إرجاع البيانات بصيغة JSON
            res.json({
                success: true,
                data: data,
                filename: filename
            });
        }
    } catch (error) {
        console.error('Export data error:', error);
        res.status(500).json({ 
            success: false,
            error: 'فشل في تصدير البيانات' 
        });
    }
});

// دالة مساعدة لتحويل البيانات إلى CSV
function convertToCSV(data) {
    if (!data || data.length === 0) {
        return '';
    }
    
    const headers = Object.keys(data[0]);
    const csvRows = [];
    
    // إضافة الرأس
    csvRows.push(headers.join(','));
    
    // إضافة الصفوف
    for (const row of data) {
        const values = headers.map(header => {
            const value = row[header];
            // معالجة القيم الخاصة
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
    
    return csvRows.join('\n');
}

module.exports = router;
