const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authenticateToken = require('../middleware/authMiddleware');
const isSuperAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'super_admin') {
        next();
    } else {
        return res.status(403).json({ message: 'Admin privileges required.' });
    }
};
const adminMiddleware = [authenticateToken, isSuperAdmin];
router.get('/pending-users', adminMiddleware, adminController.getPendingUsers);
router.put('/users/:userId/status', adminMiddleware, adminController.updateUserStatus);
router.post('/specialties', adminMiddleware, adminController.addSpecialty);
router.put('/specialties/:id', adminMiddleware, adminController.updateSpecialty); // This is line 20
router.post('/surgeries', adminMiddleware, adminController.addSurgery);
router.put('/surgeries/:id', adminMiddleware, adminController.updateSurgery);
router.get('/partner-inquiries', adminMiddleware, adminController.getPartnerInquiries);
router.get('/reviews', adminMiddleware, adminController.getAllReviews);
router.put('/reviews/:reviewId/status', adminMiddleware, adminController.updateReviewStatus);
module.exports = router;