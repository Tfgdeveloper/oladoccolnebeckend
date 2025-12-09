const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patientController');
const authenticateToken = require('../middleware/authMiddleware');
router.post('/appointments', authenticateToken, patientController.bookAppointment);
router.get('/my-bookings', patientController.getMyBookings);
module.exports = router;