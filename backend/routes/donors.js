const express = require('express');
const router = express.Router();
const DonorController = require('../controllers/donorController');
const { authenticate, logActivity } = require('../middleware/auth');

// تطبيق middleware المصادقة على جميع المسارات
router.use(authenticate);

// مسارات CRUD للمتبرعين
router.get('/', logActivity('READ', 'donors'), DonorController.getAllDonors);
router.get('/search', logActivity('SEARCH', 'donors'), DonorController.searchDonors);
router.get('/stats', logActivity('READ', 'donors'), DonorController.getDonorStats);
router.get('/:id', logActivity('READ', 'donors'), DonorController.getDonorById);
router.get('/:id/history', logActivity('READ', 'donors'), DonorController.getDonorHistory);
router.post('/', logActivity('CREATE', 'donors'), DonorController.createDonor);
router.put('/:id', logActivity('UPDATE', 'donors'), DonorController.updateDonor);
router.delete('/:id', logActivity('DELETE', 'donors'), DonorController.deleteDonor);

module.exports = router;