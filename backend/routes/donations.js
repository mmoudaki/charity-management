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
        const donations = await db.query(`
            SELECT 
                d.*,
                dr.full_name as donor_name,
                p.full_name as patient_name
            FROM donations d
            LEFT JOIN donors dr ON d.donor_id = dr.id
            LEFT JOIN patients p ON d.patient_id = p.id
            ORDER BY d.donation_date DESC
        `);
        res.json(donations);
    } catch (error) {
        console.error('Error fetching donations:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Endpoint to get overdue donations
router.get('/overdue', async (req, res) => {
    try {
        const overdueDonations = await db.query(`
            SELECT d.*, DATEDIFF(CURDATE(), COALESCE(d.next_donation_date, d.created_at)) as days_overdue
            FROM donors d
            WHERE d.donation_status = 'active' AND d.monthly_donation > 0
            AND (d.next_donation_date IS NULL OR d.next_donation_date < CURDATE())
            ORDER BY days_overdue DESC
        `);
        res.json(overdueDonations);
    } catch (error) {
        console.error('Error fetching overdue donations:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Endpoint to process monthly donations
router.post('/process-monthly', async (req, res) => {
    try {
        const result = await db.query(`
            UPDATE donations
            SET payment_status = 'completed', donation_date = CURDATE()
            WHERE is_monthly = true AND payment_status = 'pending'
        `);
        res.json({ success: true, message: 'تمت معالجة التبرعات الشهرية بنجاح', result });
    } catch (error) {
        console.error('Error processing monthly donations:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
