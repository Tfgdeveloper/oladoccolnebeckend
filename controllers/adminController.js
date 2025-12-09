const db = require('../db');
exports.getPendingUsers = async (req, res) => {
    try {
        const [users] = await db.query("SELECT id, full_name, email, role, phone_number, city, created_at FROM users WHERE status = 'pending' ORDER BY created_at ASC");
        res.json(users);
    } catch (error) { res.status(500).json({ error: 'Failed to fetch pending users.' }); }
};
exports.updateUserStatus = async (req, res) => {
    const { userId } = req.params;
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'Invalid status.' });
    try {
        const [result] = await db.query("UPDATE users SET status = ? WHERE id = ?", [status, userId]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found.' });
        res.json({ message: `User has been ${status}.` });
    } catch (error) { res.status(500).json({ error: `Failed to update status.` }); }
};
exports.addSpecialty = async (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required.' });
    try {
        const [result] = await db.query('INSERT INTO specialties (name) VALUES (?)', [name]);
        res.status(201).json({ message: 'Specialty added.', specialtyId: result.insertId });
    } catch (error) { res.status(500).json({ error: 'Failed to add specialty.' }); }
};
exports.updateSpecialty = async (req, res) => {
    const { name } = req.body;
    const { id } = req.params;
    if (!name) return res.status(400).json({ message: 'Name is required.' });
    try {
        const [result] = await db.query('UPDATE specialties SET name = ? WHERE id = ?', [name, id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Specialty not found.' });
        res.json({ message: 'Specialty updated.' });
    } catch (error) { res.status(500).json({ error: 'Failed to update specialty.' }); }
};
exports.addSurgery = async (req, res) => {
    const { surgery_name, description } = req.body;
    if (!surgery_name) return res.status(400).json({ message: 'Name is required.' });
    try {
        const [result] = await db.query('INSERT INTO surgeries (surgery_name, description) VALUES (?, ?)', [surgery_name, description]);
        res.status(201).json({ message: 'Surgery added.', surgeryId: result.insertId });
    } catch (error) { res.status(500).json({ error: 'Failed to add surgery.' }); }
};
exports.updateSurgery = async (req, res) => {
    const { surgery_name, description } = req.body;
    const { id } = req.params;
    if (!surgery_name) return res.status(400).json({ message: 'Name is required.' });
    try {
        const [result] = await db.query('UPDATE surgeries SET surgery_name = ?, description = ? WHERE id = ?', [surgery_name, description, id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Surgery not found.' });
        res.json({ message: 'Surgery updated.' });
    } catch (error) { res.status(500).json({ error: 'Failed to update surgery.' }); }
};

exports.getPartnerInquiries = async (req, res) => {
    try {
        const [inquiries] = await db.query('SELECT * FROM partner_inquiries ORDER BY created_at DESC');
        res.json(inquiries);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch partner inquiries.' });
    }
};

exports.getAllReviews = async (req, res) => {
    try {
        const [reviews] = await db.query('SELECT * FROM reviews ORDER BY created_at DESC');
        res.json(reviews);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch reviews.' });
    }
};

exports.updateReviewStatus = async (req, res) => {
    const { reviewId } = req.params;
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status.' });
    }
    try {
        await db.query('UPDATE reviews SET status = ? WHERE id = ?', [status, reviewId]);
        res.json({ message: `Review has been ${status}.` });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update review status.' });
    }
};
