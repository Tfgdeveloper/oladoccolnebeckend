// controllers/surgeryController.js
const db = require('../db');

// --- Middleware ---
const isSuperAdmin = (req, res, next) => {
    if (req.user.role !== 'super_admin') {
        return res.status(403).json({ message: 'Access denied. Administrator privileges required.' });
    }
    next();
};

const isDoctor = (req, res, next) => {
    if (req.user.role !== 'doctor') {
        return res.status(403).json({ message: 'Access denied. Only doctors can perform this action.' });
    }
    next();
};


// --- PUBLIC CONTROLLERS ---

// Get a list of all surgery types available on the platform
exports.getAllSurgeryTypes = async (req, res) => {
    try {
        const [surgeries] = await db.query('SELECT * FROM surgeries ORDER BY surgery_name ASC');
        res.json(surgeries);
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while fetching surgeries.' });
    }
};

// NEW: Search for doctors who perform a specific surgery
exports.findDoctorsForSurgery = async (req, res) => {
    const surgeryId = req.params.surgeryId;
    try {
        const [doctors] = await db.query(
            `SELECT u.id, u.full_name, dp.specialty, dp.city, dp.profile_picture_url
             FROM users u
             JOIN doctor_profiles dp ON u.id = dp.user_id
             JOIN doctor_surgery_offerings dso ON u.id = dso.doctor_user_id
             WHERE dso.surgery_id = ?`,
            [surgeryId]
        );
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while finding doctors for this surgery.' });
    }
};


// --- PROTECTED DOCTOR CONTROLLERS ---

// NEW: For a doctor to add a surgery to their profile
exports.addSurgeryToMyProfile = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    const { surgery_id } = req.body;
    if (!surgery_id) {
        return res.status(400).json({ message: 'A surgery_id is required.' });
    }
    try {
        await db.query(
            'INSERT INTO doctor_surgery_offerings (doctor_user_id, surgery_id) VALUES (?, ?)',
            [doctorUserId, surgery_id]
        );
        res.status(201).json({ message: 'Surgery added to your profile successfully.' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'You already offer this surgery.' });
        }
        res.status(500).json({ error: 'An error occurred while adding the surgery to your profile.' });
    }
}];

// NEW: For a doctor to see the list of surgeries they offer
exports.getMyOfferedSurgeries = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    try {
        const [surgeries] = await db.query(
            `SELECT s.id, s.surgery_name
             FROM surgeries s
             JOIN doctor_surgery_offerings dso ON s.id = dso.surgery_id
             WHERE dso.doctor_user_id = ?`,
            [doctorUserId]
        );
        res.json(surgeries);
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while fetching your offered surgeries.' });
    }
}];

// NEW: For a doctor to remove a surgery from their profile
exports.removeSurgeryFromMyProfile = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    const { offeringId } = req.params; // We'll use the offering ID to delete
    try {
        const [result] = await db.query(
            'DELETE FROM doctor_surgery_offerings WHERE id = ? AND doctor_user_id = ?',
            [offeringId, doctorUserId]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Offering not found or you do not have permission to delete it.' });
        }
        res.json({ message: 'Surgery removed from your profile successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while removing the surgery.' });
    }
}];


// --- PROTECTED SUPER ADMIN CONTROLLERS (for managing the master list) ---

// Add a new type of surgery to the platform
exports.addSurgeryType = [isSuperAdmin, async (req, res) => {
    const { surgery_name, description, avg_cost_estimate } = req.body;
    // ... (logic is the same as the old 'addSurgery')
    try {
        const [result] = await db.query(
            'INSERT INTO surgeries (surgery_name, description, avg_cost_estimate) VALUES (?, ?, ?)',
            [surgery_name, description, avg_cost_estimate]
        );
        res.status(201).json({ message: 'Surgery type added successfully.', surgeryId: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while adding the surgery type.' });
    }
}];

// Update a surgery type
exports.updateSurgeryType = [isSuperAdmin, async (req, res) => {
    const { surgery_name, description, avg_cost_estimate } = req.body;
    // ... (logic is the same as the old 'updateSurgery')
    try {
        await db.query(
            'UPDATE surgeries SET surgery_name = ?, description = ?, avg_cost_estimate = ? WHERE id = ?',
            [surgery_name, description, avg_cost_estimate, req.params.id]
        );
        res.json({ message: 'Surgery type updated successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while updating the surgery type.' });
    }
}];

// Delete a surgery type from the platform
exports.deleteSurgeryType = [isSuperAdmin, async (req, res) => {
    // ... (logic is the same as the old 'deleteSurgery')
    try {
        await db.query('DELETE FROM surgeries WHERE id = ?', [req.params.id]);
        res.json({ message: 'Surgery type deleted successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while deleting the surgery type.' });
    }
}];