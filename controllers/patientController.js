const db = require('../db');
exports.bookAppointment = async (req, res) => {
    const patientUserId = req.user.id;
    const { doctor_user_id, appointment_time } = req.body;
    try {
        await db.query(
            'INSERT INTO appointments (patient_user_id, doctor_user_id, appointment_time) VALUES (?, ?, ?)',
            [patientUserId, doctor_user_id, appointment_time]
        );
        res.status(201).json({ message: 'Appointment booked successfully!' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'This time slot is no longer available.' });
        }
        res.status(500).json({ error: 'Failed to book appointment.' });
    }
};
exports.getMyBookings = async (req, res) => {
    const patientUserId = req.user.id;
    try {
        // We use a JOIN to get the doctor's name and specialty along with the appointment details
        const [bookings] = await db.query(
            `SELECT 
                a.id as appointment_id,
                a.appointment_time,
                a.status,
                u.full_name as doctor_name,
                s.name as specialty_name
             FROM appointments a
             JOIN users u ON a.doctor_user_id = u.id
             JOIN doctor_profiles dp ON a.doctor_user_id = dp.user_id
             JOIN specialties s ON dp.specialty_id = s.id
             WHERE a.patient_user_id = ?
             ORDER BY a.appointment_time ASC`,
            [patientUserId]
        );
        res.json(bookings);
    } catch (error) {
        console.error("Get My Bookings Error:", error);
        res.status(500).json({ error: 'Failed to fetch your appointments.' });
    }
};