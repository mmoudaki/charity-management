const express = require('express');
const router = express.Router();
const DonationController = require('../controllers/donationController');
const { authenticate, logActivity } = require('../middleware/auth');

// تطبيق middleware المصادقة على جميع المسارات
router.use(authenticate);

// مسارات CRUD للتبرعات
router.get('/', logActivity('READ', 'donations'), DonationController.getAllDonations);
router.get('/stats', logActivity('READ', 'donations'), DonationController.getDonationStats);
router.get('/export', logActivity('EXPORT', 'donations'), DonationController.exportDonations);
router.get('/:id', logActivity('READ', 'donations'), DonationController.getDonationById);
router.post('/', logActivity('CREATE', 'donations'), DonationController.createDonation);
router.put('/:id', logActivity('UPDATE', 'donations'), DonationController.updateDonation);
router.patch('/:id/status', logActivity('UPDATE', 'donations'), DonationController.updateDonationStatus);
router.delete('/:id', logActivity('DELETE', 'donations'), DonationController.deleteDonation);
router.post('/process-monthly', logActivity('PROCESS', 'donations'), DonationController.processMonthlyDonations);

module.exports = router;