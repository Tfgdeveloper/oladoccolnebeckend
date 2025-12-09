// routes/surgeryRoutes.js
const express = require('express');
const router = express.Router();
const surgeryController = require('../controllers/surgeryController');
const authenticateToken = require('../middleware/authMiddleware');

// --- PUBLIC ROUTES ---
// Get all available surgery types
// GET /api/surgeries/types
router.get('/types', surgeryController.getAllSurgeryTypes); // Make sure this matches the export

// Find doctors who perform a specific surgery
// GET /api/surgeries/find-doctors/1
router.get('/find-doctors/:surgeryId', surgeryController.findDoctorsForSurgery); // Make sure this matches


// --- PROTECTED DOCTOR ROUTES ---
// GET /api/surgeries/my-offerings
router.get('/my-offerings', authenticateToken, surgeryController.getMyOfferedSurgeries);
// POST /api/surgeries/my-offerings
router.post('/my-offerings', authenticateToken, surgeryController.addSurgeryToMyProfile);
// DELETE /api/surgeries/my-offerings/5
router.delete('/my-offerings/:offeringId', authenticateToken, surgeryController.removeSurgeryFromMyProfile);


// --- PROTECTED SUPER ADMIN ROUTES ---
// POST /api/surgeries/types
router.post('/types', authenticateToken, surgeryController.addSurgeryType);
// PUT /api/surgeries/types/1
router.put('/types/:id', authenticateToken, surgeryController.updateSurgeryType);
// DELETE /api/surgeries/types/1
router.delete('/types/:id', authenticateToken, surgeryController.deleteSurgeryType);


module.exports = router;