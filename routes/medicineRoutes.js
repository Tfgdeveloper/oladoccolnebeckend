// routes/medicineRoutes.js
const express = require('express');
const router = express.Router();
const medicineController = require('../controllers/medicineController');
const authenticateToken = require('../middleware/authMiddleware');

// --- Public Routes ---
router.get('/', medicineController.getAllMedicines);
router.get('/:id', medicineController.getMedicineById);

// --- Protected Admin Routes ---
router.post('/', authenticateToken, medicineController.addMedicine);
router.put('/:id', authenticateToken, medicineController.updateMedicine);
router.delete('/:id', authenticateToken, medicineController.deleteMedicine);

module.exports = router;