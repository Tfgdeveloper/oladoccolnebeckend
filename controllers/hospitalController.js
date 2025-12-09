// controllers/hospitalController.js
const db = require('../db');

// --- Middleware to check for Super Admin role ---
const isSuperAdmin = (req, res, next) => {
    if (req.user.role !== 'super_admin') {
        return res.status(403).json({ message: 'Access denied. Administrator privileges required.' });
    }
    next();
};

const isHospitalAdmin = (req, res, next) => {
    if (req.user.role !== 'hospital_admin') {
        return res.status(403).json({ message: 'Access denied. Hospital admin privileges required.' });
    }
    next();
};

// =================================================================
//                      ADMIN-ONLY CONTROLLERS
// =================================================================

// Controller for an admin to add a new hospital
exports.addHospital = [isSuperAdmin, async (req, res) => {
    const { name, city, address, phone_number, about } = req.body;
    if (!name || !city) {
        return res.status(400).json({ message: 'Hospital name and city are required.' });
    }
    try {
        const [result] = await db.query(
            'INSERT INTO hospitals (name, city, address, phone_number, about) VALUES (?, ?, ?, ?, ?)',
            [name, city, address, phone_number, about]
        );
        res.status(201).json({ message: 'Hospital added successfully.', hospitalId: result.insertId });
    } catch (error) {
        console.error("Add Hospital Error:", error);
        res.status(500).json({ error: 'Failed to add hospital.' });
    }
}];

// Controller for an admin to link a doctor to a hospital
exports.linkDoctorToHospital = [isSuperAdmin, async (req, res) => {
    const { doctor_user_id, hospital_id } = req.body;
    if (!doctor_user_id || !hospital_id) {
        return res.status(400).json({ message: 'Doctor ID and Hospital ID are required.' });
    }
    try {
        await db.query(
            'INSERT INTO doctor_hospital_affiliations (doctor_user_id, hospital_id) VALUES (?, ?)',
            [doctor_user_id, hospital_id]
        );
        res.status(201).json({ message: 'Doctor successfully affiliated with the hospital.' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'This doctor is already affiliated with this hospital.' });
        }
        console.error("Link Doctor Error:", error);
        res.status(500).json({ error: 'Failed to link doctor to hospital.' });
    }
}];


// =================================================================
//                      PUBLIC CONTROLLERS
// =================================================================

// Controller to get a list of all hospitals, optionally filtered by city
exports.getAllHospitals = async (req, res) => {
    const { city } = req.query;
    let sql = 'SELECT id, name, city, address, logo_url FROM hospitals';
    const params = [];

    if (city) {
        sql += ' WHERE city = ?';
        params.push(city);
    }
    sql += ' ORDER BY name ASC';

    try {
        const [hospitals] = await db.query(sql, params);
        res.json(hospitals);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch hospitals.' });
    }
};

// Controller to get the full details of a single hospital page
exports.getHospitalById = async (req, res) => {
    const { hospitalId } = req.params;
    try {
        // 1. Get the main hospital details
        const [hospitalRows] = await db.query('SELECT * FROM hospitals WHERE id = ?', [hospitalId]);
        if (hospitalRows.length === 0) {
            return res.status(404).json({ message: 'Hospital not found.' });
        }
        const hospitalData = hospitalRows[0];

        // 2. Get the list of doctors affiliated with this hospital
        const [doctorRows] = await db.query(
            `SELECT u.id, u.full_name, s.name as specialty_name, dp.experience_years, dp.consultation_fee, dp.profile_picture_url
             FROM users u
             JOIN doctor_profiles dp ON u.id = dp.user_id
             JOIN specialties s ON dp.specialty_id = s.id
             JOIN doctor_hospital_affiliations dha ON u.id = dha.doctor_user_id
             WHERE dha.hospital_id = ? AND u.status = 'approved'`,
            [hospitalId]
        );

        // 3. Combine the data and send the response
        const response = {
            ...hospitalData,
            doctors: doctorRows
        };
        res.json(response);
    } catch (error) {
        console.error("Get Hospital by ID Error:", error);
        res.status(500).json({ error: 'Failed to fetch hospital details.' });
    }
};

// =================================================================
//                 HOSPITAL ADMIN DASHBOARD CONTROLLERS
// =================================================================

// Controller for a hospital admin to get their OWN hospital's profile
exports.getMyHospitalProfile = [isHospitalAdmin, async (req, res) => {
    const adminUserId = req.user.id;
    try {
        // Fetch the hospital managed by this user
        const [hospitalRows] = await db.query('SELECT * FROM hospitals WHERE admin_user_id = ?', [adminUserId]);
        if (hospitalRows.length === 0) {
            return res.status(404).json({ message: 'No hospital is associated with your account.' });
        }
        const hospitalData = hospitalRows[0];
        
        // Fetch the doctors affiliated with this hospital
        const [doctorRows] = await db.query(
            `SELECT u.id, u.full_name, s.name as specialty_name
             FROM users u
             JOIN doctor_profiles dp ON u.id = dp.user_id
             JOIN specialties s ON dp.specialty_id = s.id
             JOIN doctor_hospital_affiliations dha ON u.id = dha.doctor_user_id
             WHERE dha.hospital_id = ?`,
            [hospitalData.id]
        );
        
        const response = { ...hospitalData, doctors: doctorRows };
        res.json(response);

    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch hospital profile.' });
    }
}];

// Controller for a hospital admin to update their OWN hospital's details
exports.updateMyHospitalProfile = [isHospitalAdmin, async (req, res) => {
    const adminUserId = req.user.id;
    const { name, city, address, phone_number, about } = req.body;
    try {
        const [result] = await db.query(
            'UPDATE hospitals SET name = ?, city = ?, address = ?, phone_number = ?, about = ? WHERE admin_user_id = ?',
            [name, city, address, phone_number, about, adminUserId]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'No hospital found to update for your account.' });
        }
        res.json({ message: 'Hospital profile updated successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update hospital profile.' });
    }
}];

// Controller for a hospital admin to add a doctor to their hospital
exports.addDoctorToMyHospital = [isHospitalAdmin, async (req, res) => {
    const adminUserId = req.user.id;
    const { doctor_user_id } = req.body;
    if (!doctor_user_id) return res.status(400).json({ message: 'Doctor ID is required.' });

    try {
        // First, get the hospital ID managed by this admin
        const [hospitalRows] = await db.query('SELECT id FROM hospitals WHERE admin_user_id = ?', [adminUserId]);
        if (hospitalRows.length === 0) return res.status(404).json({ message: 'No hospital associated with your account.' });
        const hospitalId = hospitalRows[0].id;

        // Now, create the affiliation
        await db.query(
            'INSERT INTO doctor_hospital_affiliations (doctor_user_id, hospital_id) VALUES (?, ?)',
            [doctor_user_id, hospitalId]
        );
        res.status(201).json({ message: 'Doctor successfully added to your hospital.' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'This doctor is already listed at your hospital.' });
        }
        res.status(500).json({ error: 'Failed to add doctor to hospital.' });
    }
}];