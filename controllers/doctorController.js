// controllers/doctorController.js
const db = require('../db');

// Middleware to ensure the user is a doctor
const isDoctor = (req, res, next) => {
    if (req.user.role !== 'doctor') {
        return res.status(403).json({ message: 'Access denied. Only doctors can perform this action.' });
    }
    next();
};

// --- PROFILE MANAGEMENT ---
exports.getMyProfile = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    try {
        const [rows] = await db.query(
            `SELECT u.full_name, u.email, u.phone_number, u.city, u.status, dp.*, s.name as specialty_name
             FROM users u
             JOIN doctor_profiles dp ON u.id = dp.user_id
             LEFT JOIN specialties s ON dp.specialty_id = s.id
             WHERE u.id = ?`,
            [doctorUserId]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Doctor profile not found.' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch your profile.' });
    }
}];

exports.updateMyProfile = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    // Fields from doctor_profiles table
    const { bio, experience_years, consultation_fee, area } = req.body;
    // Fields from users table
    const { full_name, phone_number, city } = req.body;
    
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        await connection.query(
        'UPDATE doctor_profiles SET bio = ?, experience_years = ?, consultation_fee = ?, area = ? WHERE user_id = ?', // <-- Add 'area = ?'
        [bio, experience_years, consultation_fee, area, doctorUserId]
        );
        
        await connection.query(
            'UPDATE doctor_profiles SET bio = ?, experience_years = ?, consultation_fee = ? WHERE user_id = ?',
            [bio, experience_years, consultation_fee, doctorUserId]
        );

        await connection.commit();
        res.json({ message: 'Your profile has been updated successfully.' });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: 'Failed to update your profile.' });
    } finally {
        connection.release();
    }
}];


// --- SURGERY OFFERINGS MANAGEMENT ---
exports.addSurgeryToMyOfferings = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    const { surgery_id } = req.body;
    if (!surgery_id) return res.status(400).json({ message: 'A surgery_id is required.' });

    try {
        await db.query(
            'INSERT INTO doctor_surgery_offerings (doctor_user_id, surgery_id) VALUES (?, ?)',
            [doctorUserId, surgery_id]
        );
        res.status(201).json({ message: 'Surgery added to your offerings.' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'You already offer this surgery.' });
        res.status(500).json({ error: 'Failed to add surgery.' });
    }
}];

exports.getMyOfferedSurgeries = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    try {
        const [surgeries] = await db.query(
            `SELECT s.id, s.surgery_name, dso.id as offering_id
             FROM surgeries s
             JOIN doctor_surgery_offerings dso ON s.id = dso.surgery_id
             WHERE dso.doctor_user_id = ?`,
            [doctorUserId]
        );
        res.json(surgeries);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch your offered surgeries.' });
    }
}];

exports.removeSurgeryFromMyOfferings = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    const { offeringId } = req.params;
    try {
        const [result] = await db.query(
            'DELETE FROM doctor_surgery_offerings WHERE id = ? AND doctor_user_id = ?',
            [offeringId, doctorUserId]
        );
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Offering not found or you do not have permission.' });
        res.json({ message: 'Surgery removed from your offerings.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to remove surgery.' });
    }
}];
exports.addMySchedule = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    const { day_of_week, start_time, end_time, slot_duration_minutes } = req.body;

    // Add validation
    if (day_of_week === undefined || !start_time || !end_time || !slot_duration_minutes) {
        return res.status(400).json({ message: 'All schedule fields are required.' });
    }

    try {
        await db.query(
            'INSERT INTO doctor_schedules (doctor_user_id, day_of_week, start_time, end_time, slot_duration_minutes) VALUES (?, ?, ?, ?, ?)',
            [doctorUserId, day_of_week, start_time, end_time, slot_duration_minutes]
        );
        res.status(201).json({ message: 'Schedule slot added.' });
    } catch (error) {
        // This will catch if a doctor tries to add the exact same time slot twice
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'This exact schedule slot already exists for this day.' });
        }
        console.error("Add Schedule Error:", error); // Log the actual error to the backend terminal
        res.status(500).json({ error: 'Failed to add schedule due to a server error.' });
    }
}];

exports.getMySchedules = [isDoctor, async (req, res) => {
    const doctorUserId = req.user.id;
    try {
        const [schedules] = await db.query('SELECT * FROM doctor_schedules WHERE doctor_user_id = ? ORDER BY day_of_week, start_time', [doctorUserId]);
        res.json(schedules);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch schedules.' });
    }
}];

exports.deleteMySchedule = [isDoctor, async (req, res) => {
    const { scheduleId } = req.params;
    const doctorUserId = req.user.id;
    try {
        await db.query('DELETE FROM doctor_schedules WHERE id = ? AND doctor_user_id = ?', [scheduleId, doctorUserId]);
        res.json({ message: 'Schedule slot deleted.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete schedule.' });
    }
}];