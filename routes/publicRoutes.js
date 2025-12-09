// routes/publicRoutes.js
const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

// --- Specialties ---
// GET /api/public/specialties
router.get('/specialties', publicController.getAllSpecialties);

// --- Surgeries ---
// GET /api/public/surgeries
router.get('/surgeries', publicController.getAllSurgeries);

// --- Doctors ---
// GET /api/public/doctors/specialty/5
router.get('/doctors/specialty/:specialtyId', publicController.findDoctorsBySpecialty);

// GET /api/public/doctors/profile/123
router.get('/doctors/profile/:doctorId', publicController.getDoctorPublicProfile);

router.get('/doctors/:doctorId/surgeries', publicController.getSurgeriesByDoctor);
// GET /api/public/doctors/123/availability?date=2024-10-28
router.get('/doctors/:doctorId/availability', publicController.getDoctorAvailability);

router.get('/conditions', publicController.getAllConditions);

router.post('/partner-inquiry', publicController.submitPartnerInquiry);

router.post('/reviews', publicController.submitReview);

router.get('/reviews', publicController.getApprovedReviews);
router.get('/doctors/search', publicController.searchDoctors);
router.get('/city/:city', publicController.getCityPageData);
router.get('/pakistan/:citySlug/:specialtySlug', publicController.findDoctorsByCityAndSpecialty);

module.exports = router;