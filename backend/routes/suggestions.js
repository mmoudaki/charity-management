const express = require('express');
const router = express.Router();
const SuggestionController = require('../controllers/suggestionController');
const { authenticate, logActivity } = require('../middleware/auth');

// مسارات للاقتراحات (المتبرعين يمكنهم الوصول بدون تسجيل دخول لإنشاء اقتراحات)
router.post('/', SuggestionController.createSuggestion);

// تطبيق middleware المصادقة على المسارات الأخرى
router.use(authenticate);

// مسارات إدارة الاقتراحات (للمديرين فقط)
router.get('/', logActivity('READ', 'patient_suggestions'), SuggestionController.getAllSuggestions);
router.get('/pending', logActivity('READ', 'patient_suggestions'), SuggestionController.getPendingSuggestions);
router.get('/:id', logActivity('READ', 'patient_suggestions'), SuggestionController.getSuggestionById);
router.patch('/:id/approve', logActivity('UPDATE', 'patient_suggestions'), SuggestionController.approveSuggestion);
router.patch('/:id/reject', logActivity('UPDATE', 'patient_suggestions'), SuggestionController.rejectSuggestion);
router.delete('/:id', logActivity('DELETE', 'patient_suggestions'), SuggestionController.deleteSuggestion);

module.exports = router;