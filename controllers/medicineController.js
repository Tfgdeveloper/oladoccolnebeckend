// controllers/medicineController.js
const db = require('../db');

// Middleware to check if the user is a Super Admin
const isSuperAdmin = (req, res, next) => {
    if (req.user.role !== 'super_admin') {
        return res.status(403).json({ message: 'Access denied. Administrator privileges required.' });
    }
    next();
};

// --- PUBLIC CONTROLLERS ---
exports.getAllMedicines = async (req, res) => {
    const { search } = req.query;
    let sql = 'SELECT id, name, price, image_url FROM medicines';
    const params = [];
    if (search) {
        sql += ' WHERE name LIKE ?';
        params.push(`%${search}%`);
    }
    sql += ' ORDER BY name ASC';
    try {
        const [medicines] = await db.query(sql, params);
        res.json(medicines);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch medicines.' });
    }
};

exports.getMedicineById = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Medicine not found.' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch medicine details.' });
    }
};

// --- PROTECTED ADMIN CONTROLLERS ---
exports.addMedicine = [isSuperAdmin, async (req, res) => {
    const { name, description, price, stock_quantity, image_url } = req.body;
    if (!name || price === undefined || stock_quantity === undefined) {
        return res.status(400).json({ message: 'Name, price, and stock quantity are required.' });
    }
    try {
        const [result] = await db.query(
            'INSERT INTO medicines (name, description, price, stock_quantity, image_url) VALUES (?, ?, ?, ?, ?)',
            [name, description, price, stock_quantity, image_url]
        );
        res.status(201).json({ message: 'Medicine added.', medicineId: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Failed to add medicine.' });
    }
}];

exports.updateMedicine = [isSuperAdmin, async (req, res) => {
    const { name, description, price, stock_quantity, image_url } = req.body;
    try {
        await db.query(
            'UPDATE medicines SET name = ?, description = ?, price = ?, stock_quantity = ?, image_url = ? WHERE id = ?',
            [name, description, price, stock_quantity, image_url, req.params.id]
        );
        res.json({ message: 'Medicine updated.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update medicine.' });
    }
}];

exports.deleteMedicine = [isSuperAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM medicines WHERE id = ?', [req.params.id]);
        res.json({ message: 'Medicine deleted.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete medicine.' });
    }
}];