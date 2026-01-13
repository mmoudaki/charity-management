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

// Create a new donor
router.post('/', validateDonor, async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const { full_name, email, phone, city, donor_type, monthly_donation } = req.body;
        const result = await db.query(
            'INSERT INTO donors (full_name, email, phone, city, donor_type, monthly_donation) VALUES (?, ?, ?, ?, ?, ?)',
            [full_name, email, phone, city, donor_type, monthly_donation]
        );
        res.status(201).json({ success: true, id: result.insertId });
    } catch (error) {
        console.error('Error creating donor:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// الحصول على جميع المتبرعين
router.get('/', async (req, res) => {
    try {
        const donors = await db.query(`
            SELECT 
                d.*,
                COUNT(dn.id) as total_donations_count,
                COALESCE(SUM(dn.amount), 0) as total_donations_amount
            FROM donors d
            LEFT JOIN donations dn ON d.id = dn.donor_id
            GROUP BY d.id
            ORDER BY d.created_at DESC
        `);
        res.json(donors);
    } catch (error) {
        console.error('Error fetching donors:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update a donor
router.put('/:id', validateDonor, async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const { id } = req.params;
        const { full_name, email, phone, city, donor_type, monthly_donation } = req.body;
        await db.query(
            'UPDATE donors SET full_name = ?, email = ?, phone = ?, city = ?, donor_type = ?, monthly_donation = ? WHERE id = ?',
            [full_name, email, phone, city, donor_type, monthly_donation, id]
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Error updating donor:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete a donor
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM donors WHERE id = ?', [id]);
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting donor:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
