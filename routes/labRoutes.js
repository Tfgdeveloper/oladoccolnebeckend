// routes/labRoutes.js
const express = require('express');
const router = express.Router();
const labController = require('../controllers/labController');
const authenticateToken = require('../middleware/authMiddleware');

// --- PUBLIC ROUTES ---
// GET /api/labs/test-types
router.get('/test-types', labController.getAllTestTypes);

// GET /api/labs/find-by-test/1?city=Lahore
router.get('/find-by-test/:testId', labController.findLabsByTest);


// --- PROTECTED LAB ADMIN ROUTES ---
router.get('/profile/me', authenticateToken, labController.getMyLabProfile);
router.put('/profile/me', authenticateToken, labController.updateMyLabProfile);
router.get('/offerings/me', authenticateToken, labController.getMyOfferedTests);
router.post('/offerings/me', authenticateToken, labController.addTestToMyOfferings);

module.exports = router;