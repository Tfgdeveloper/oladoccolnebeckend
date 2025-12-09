const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
exports.register = async (req, res) => {
    const { email, password, full_name, role, specialty_id, phone_number, city } = req.body;
    if (!email || !password || !full_name || !role) return res.status(400).json({ message: 'Core fields are required.' });
    if (!['patient', 'doctor', 'lab_admin', 'hospital_admin', 'super_admin'].includes(role)) return res.status(400).json({ message: 'Invalid role.' });
    const initialStatus = (role !== 'patient') ? 'pending' : 'approved';
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const hashedPassword = await bcrypt.hash(password, 10);
        const [userResult] = await connection.query('INSERT INTO users (email, password, full_name, phone_number, city, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)', [email, hashedPassword, full_name, phone_number, city, role, initialStatus]);
        const userId = userResult.insertId;
        if (role === 'doctor') {
            if (!specialty_id) throw new Error('Specialty is required for doctors.');
            await connection.query('INSERT INTO doctor_profiles (user_id, specialty_id) VALUES (?, ?)', [userId, specialty_id]);
        }
        if (role === 'lab_admin') {
            await connection.query('INSERT INTO lab_profiles (user_id, lab_name) VALUES (?, ?)', [userId, `${full_name}'s Lab`]);
        }
        if (role === 'hospital_admin') {
            await connection.query('INSERT INTO hospitals (name, city, admin_user_id) VALUES (?, ?, ?)', [`${full_name}'s Hospital`, city || 'Not Specified', userId]);
        }
        await connection.commit();
        if (role !== 'patient') return res.status(201).json({ message: 'Application submitted! Our team will contact you for verification.', isPending: true });
        res.status(201).json({ message: 'Registration successful!', userId, isPending: false });
    } catch (error) {
        await connection.rollback();
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already registered.' });
        res.status(500).json({ error: 'Registration failed.' });
    } finally { connection.release(); }
};
exports.login = async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    try {
        const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (rows.length === 0) return res.status(401).json({ message: 'Invalid credentials.' });
        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: 'Invalid credentials.' });
        if (user.status !== 'approved') return res.status(403).json({ message: 'Account is pending approval.' });
        const payload = { user: { id: user.id, email: user.email, role: user.role } };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });
        res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
    } catch (error) { res.status(500).json({ error: 'Login failed.' }); }
};