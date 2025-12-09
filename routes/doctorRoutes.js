// routes/doctorRoutes.js
const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const authenticateToken = require('../middleware/authMiddleware');

// All routes in this file are for a logged-in doctor's private dashboard.
// The authenticateToken middleware will run for all of them.
router.use(authenticateToken);

// --- Profile Routes ---
// GET /api/doctors/profile/me
router.get('/profile/me', doctorController.getMyProfile);
// PUT /api/doctors/profile/me
router.put('/profile/me', doctorController.updateMyProfile);

// --- Surgery Offerings Routes ---
// GET /api/doctors/surgeries/my-offerings
router.get('/surgeries/my-offerings', doctorController.getMyOfferedSurgeries);
// POST /api/doctors/surgeries/my-offerings
router.post('/surgeries/my-offerings', doctorController.addSurgeryToMyOfferings);
// DELETE /api/doctors/surgeries/my-offerings/5
router.delete('/surgeries/my-offerings/:offeringId', doctorController.removeSurgeryFromMyOfferings);
// --- Schedule Routes ---
// GET /api/doctors/schedules/me
router.get('/schedules/me', doctorController.getMySchedules);
// POST /api/doctors/schedules/me
router.post('/schedules/me', doctorController.addMySchedule);
// DELETE /api/doctors/schedules/me/123
router.delete('/schedules/me/:scheduleId', doctorController.deleteMySchedule);
module.exports = router;