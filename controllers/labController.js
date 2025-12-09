// controllers/labController.js
const db = require('../db');

// --- Middleware ---
const isLabAdmin = (req, res, next) => {
    if (req.user.role !== 'lab_admin') {
        return res.status(403).json({ message: 'Access denied. Only lab admins can perform this action.' });
    }
    next();
};


// --- PUBLIC CONTROLLERS ---

// Get a list of all possible lab tests
exports.getAllTestTypes = async (req, res) => {
    try {
        const [tests] = await db.query('SELECT * FROM lab_tests ORDER BY test_name ASC');
        res.json(tests);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch lab tests.' });
    }
};

// Search for labs that offer a specific test
exports.findLabsByTest = async (req, res) => {
    const { testId } = req.params;
    const { city } = req.query;

    let sql = `
        SELECT 
            lp.id as lab_id, lp.lab_name, u.city, lp.address, lp.logo_url, 
            lp.is_home_sample_available, lto.price, lt.test_name
        FROM lab_profiles lp
        JOIN users u ON lp.user_id = u.id
        JOIN lab_test_offerings lto ON lp.id = lto.lab_id
        JOIN lab_tests lt ON lto.test_id = lt.id
        WHERE u.status = 'approved' AND lto.test_id = ?
    `;
    const params = [testId];

    if (city) {
        sql += " AND u.city = ?";
        params.push(city);
    }

    try {
        const [labs] = await db.query(sql, params);
        res.json(labs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to search for labs.' });
    }
};


// --- PROTECTED LAB ADMIN CONTROLLERS ---

// Get the profile for the logged-in lab admin
exports.getMyLabProfile = [isLabAdmin, async (req, res) => {
    const labAdminUserId = req.user.id;
    try {
        const [rows] = await db.query(
            `SELECT u.full_name, u.email, u.phone_number, u.city, lp.* 
             FROM lab_profiles lp
             JOIN users u ON lp.user_id = u.id
             WHERE lp.user_id = ?`,
            [labAdminUserId]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Lab profile not found.' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch your lab profile.' });
    }
}];

// Update the profile for the logged-in lab admin
exports.updateMyLabProfile = [isLabAdmin, async (req, res) => {
    const labAdminUserId = req.user.id;
    // from lab_profiles
    const { lab_name, address, is_home_sample_available } = req.body;
    // from users
    const { full_name, phone_number, city } = req.body;

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await connection.query(
            'UPDATE users SET full_name = ?, phone_number = ?, city = ? WHERE id = ?',
            [full_name, phone_number, city, labAdminUserId]
        );
        await connection.query(
            'UPDATE lab_profiles SET lab_name = ?, address = ?, is_home_sample_available = ? WHERE user_id = ?',
            [lab_name, address, is_home_sample_available, labAdminUserId]
        );
        await connection.commit();
        res.json({ message: 'Lab profile updated successfully.' });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: 'Failed to update lab profile.' });
    } finally {
        connection.release();
    }
}];

// Get the tests offered by the logged-in lab admin's lab
exports.getMyOfferedTests = [isLabAdmin, async (req, res) => {
    const labAdminUserId = req.user.id;
    try {
        const [rows] = await db.query(
            `SELECT lt.test_name, lto.price, lto.id as offering_id
             FROM lab_test_offerings lto
             JOIN lab_tests lt ON lto.test_id = lt.id
             JOIN lab_profiles lp ON lto.lab_id = lp.id
             WHERE lp.user_id = ?`,
             [labAdminUserId]
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch your offered tests.' });
    }
}];

// Add a test to the logged-in lab admin's offerings
exports.addTestToMyOfferings = [isLabAdmin, async (req, res) => {
    const labAdminUserId = req.user.id;
    const { test_id, price } = req.body;
    if (!test_id || price === undefined) return res.status(400).json({ message: 'Test ID and price are required.' });

    try {
        const [labRows] = await db.query('SELECT id FROM lab_profiles WHERE user_id = ?', [labAdminUserId]);
        if (labRows.length === 0) return res.status(404).json({ message: 'Lab profile not found.' });
        const labId = labRows[0].id;

        await db.query(
            'INSERT INTO lab_test_offerings (lab_id, test_id, price) VALUES (?, ?, ?)',
            [labId, test_id, price]
        );
        res.status(201).json({ message: 'Test offering added successfully.' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This lab already offers this test.' });
        res.status(500).json({ error: 'Failed to add test offering.' });
    }
}];