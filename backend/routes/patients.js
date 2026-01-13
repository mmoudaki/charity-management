const express = require('express');
const router = express.Router();
const PatientController = require('../controllers/patientController');
const { authenticate, logActivity } = require('../middleware/auth');

// تطبيق middleware المصادقة على جميع المسارات
router.use(authenticate);

// مسارات CRUD للمحتاجين
router.get('/', logActivity('READ', 'patients'), PatientController.getAllPatients);
router.get('/urgent', logActivity('READ', 'patients'), PatientController.getUrgentCases);
router.get('/stats', logActivity('READ', 'patients'), PatientController.getPatientStats);
router.get('/:id', logActivity('READ', 'patients'), PatientController.getPatientById);
router.get('/:id/donations', logActivity('READ', 'patients'), PatientController.getPatientDonations);
router.post('/', logActivity('CREATE', 'patients'), PatientController.createPatient);
router.put('/:id', logActivity('UPDATE', 'patients'), PatientController.updatePatient);
router.patch('/:id/status', logActivity('UPDATE', 'patients'), PatientController.updatePatientStatus);
router.delete('/:id', logActivity('DELETE', 'patients'), PatientController.deletePatient);

module.exports = router;