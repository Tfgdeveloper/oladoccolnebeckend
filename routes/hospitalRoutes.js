// routes/hospitalRoutes.js
const express = require('express');
const router = express.Router();
const hospitalController = require('../controllers/hospitalController');
const authenticateToken = require('../middleware/authMiddleware');

// --- PUBLIC ROUTES ---
router.get('/', hospitalController.getAllHospitals);
router.get('/:hospitalId', hospitalController.getHospitalById);

// --- PROTECTED SUPER ADMIN ROUTES ---
router.post('/', authenticateToken, hospitalController.addHospital);
router.post('/affiliate', authenticateToken, hospitalController.linkDoctorToHospital);

// --- ADD THE NEW PROTECTED HOSPITAL ADMIN ROUTES ---
router.get('/dashboard/my-profile', authenticateToken, hospitalController.getMyHospitalProfile);
router.put('/dashboard/my-profile', authenticateToken, hospitalController.updateMyHospitalProfile);
router.post('/dashboard/doctors', authenticateToken, hospitalController.addDoctorToMyHospital);

module.exports = router;