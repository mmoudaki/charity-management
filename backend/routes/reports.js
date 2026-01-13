const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/reportController');
const { authenticate, logActivity } = require('../middleware/auth');

// تطبيق middleware المصادقة على جميع المسارات
router.use(authenticate);

// مسارات التقارير
router.get('/summary', logActivity('READ', 'reports'), ReportController.getSummaryReport);
router.get('/financial', logActivity('READ', 'reports'), ReportController.getFinancialReport);
router.get('/monthly', logActivity('READ', 'reports'), ReportController.getMonthlyReport);
router.get('/donor-analytics', logActivity('READ', 'reports'), ReportController.getDonorAnalytics);
router.get('/patient-analytics', logActivity('READ', 'reports'), ReportController.getPatientAnalytics);
router.get('/export/:type', logActivity('EXPORT', 'reports'), ReportController.exportReport);

module.exports = router;