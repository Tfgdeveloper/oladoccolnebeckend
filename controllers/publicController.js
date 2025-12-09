// controllers/publicController.js
const db = require('../db');

exports.getAllSpecialties = async (req, res) => {
     try {
        // The query should select the new column
        const [specialties] = await db.query('SELECT id, name, image_url FROM specialties ORDER BY name ASC');
        res.json(specialties);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch specialties.' });
    }
};

exports.getAllSurgeries = async (req, res) => {
    try {
        const [surgeries] = await db.query('SELECT * FROM surgeries ORDER BY surgery_name ASC');
        res.json(surgeries);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch surgeries.' });
    }
};

exports.findDoctorsBySpecialty = async (req, res) => {
    const { specialtyId } = req.params;
    try {
        const [doctors] = await db.query(
            `SELECT u.id, u.full_name, u.city, dp.consultation_fee, dp.experience_years, dp.profile_picture_url, s.name as specialty_name
             FROM users u
             JOIN doctor_profiles dp ON u.id = dp.user_id
             JOIN specialties s ON dp.specialty_id = s.id
             WHERE u.role = 'doctor' AND u.status = 'approved' AND dp.specialty_id = ?`,
            [specialtyId]
        );
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ error: 'Failed to find doctors for this specialty.' });
    }
};

exports.getDoctorPublicProfile = async (req, res) => {
    const { doctorId } = req.params;
    try {
        const [rows] = await db.query(
            `SELECT u.id, u.full_name, u.city, dp.*, s.name as specialty_name
             FROM users u
             JOIN doctor_profiles dp ON u.id = dp.user_id
             LEFT JOIN specialties s ON dp.specialty_id = s.id
             WHERE u.id = ? AND u.role = 'doctor' AND u.status = 'approved'`,
            [doctorId]
        );
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Doctor not found or is not currently approved.' });
        }
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch doctor profile.' });
    }
};

exports.getSurgeriesByDoctor = async (req, res) => {
    const { doctorId } = req.params;
    try {
        const [surgeries] = await db.query(
            `SELECT s.id, s.surgery_name
             FROM surgeries s
             JOIN doctor_surgery_offerings dso ON s.id = dso.surgery_id
             WHERE dso.doctor_user_id = ?`,
            [doctorId]
        );
        res.json(surgeries);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch offered surgeries.' });
    }
};

exports.getDoctorAvailability = async (req, res) => {
    const { doctorId } = req.params;
    const { date } = req.query; // date will be in 'YYYY-MM-DD' format
    
    if (!date) return res.status(400).json({ message: 'A date is required.' });

    const dayOfWeek = new Date(date).getDay(); // 0 for Sunday, 1 for Monday...

    try {
        // 1. Get the doctor's general schedule for that day of the week
        const [scheduleRows] = await db.query(
            'SELECT * FROM doctor_schedules WHERE doctor_user_id = ? AND day_of_week = ?',
            [doctorId, dayOfWeek]
        );

        if (scheduleRows.length === 0) {
            return res.json({ availableSlots: [] }); // Doctor doesn't work on this day
        }
        const schedule = scheduleRows[0];

        // 2. Get appointments already booked for that specific date
        const [appointmentRows] = await db.query(
            "SELECT appointment_time FROM appointments WHERE doctor_user_id = ? AND DATE(appointment_time) = ?",
            [doctorId, date]
        );
        const bookedTimes = appointmentRows.map(appt => appt.appointment_time.toTimeString().slice(0, 5)); // "HH:MM"

        // 3. Generate all possible time slots for the day
        const availableSlots = [];
        let currentTime = new Date(`${date}T${schedule.start_time}`);
        const endTime = new Date(`${date}T${schedule.end_time}`);

        while (currentTime < endTime) {
            const timeString = currentTime.toTimeString().slice(0, 5); // "HH:MM"
            
            // 4. Add the slot only if it's not already booked
            if (!bookedTimes.includes(timeString)) {
                availableSlots.push(timeString);
            }
            
            // Move to the next slot
            currentTime.setMinutes(currentTime.getMinutes() + schedule.slot_duration_minutes);
        }

        res.json({ availableSlots });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to get availability.' });
    }
};

exports.getAllConditions = async (req, res) => {
    try {
        // We select all columns, including the important specialty_id
        const [conditions] = await db.query('SELECT * FROM conditions ORDER BY name ASC');
        res.json(conditions);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch conditions.' });
    }
};

exports.submitPartnerInquiry = async (req, res) => {
    const { name, company_name, contact_number, email } = req.body;
    if (!name || !company_name || !email) {
        return res.status(400).json({ message: 'Name, company name, and email are required.' });
    }
    try {
        await db.query(
            'INSERT INTO partner_inquiries (name, company_name, contact_number, email) VALUES (?, ?, ?, ?)',
            [name, company_name, contact_number, email]
        );
        res.status(201).json({ message: 'Your inquiry has been submitted successfully! Our team will contact you shortly.' });
    } catch (error) {
        console.error("Partner Inquiry Error:", error);
        res.status(500).json({ error: 'Failed to submit your inquiry.' });
    }
};

exports.submitReview = async (req, res) => {
    const { patient_name, rating, comment } = req.body;
    if (!patient_name || !rating) {
        return res.status(400).json({ message: 'Name and rating are required.' });
    }
    try {
        await db.query(
            'INSERT INTO reviews (patient_name, rating, comment) VALUES (?, ?, ?)',
            [patient_name, rating, comment]
        );
        res.status(201).json({ message: 'Thank you! Your review has been submitted for approval.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to submit your review.' });
    }
};

exports.getApprovedReviews = async (req, res) => {
    try {
        const [reviews] = await db.query(
            "SELECT * FROM reviews WHERE status = 'approved' ORDER BY created_at DESC"
        );
        res.json(reviews);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch reviews.' });
    }
};

exports.searchDoctors = async (req, res) => {
    const { q, city } = req.query; // 'q' is our general search term
    let sql = `SELECT u.id, u.full_name, s.name as specialty_name
               FROM users u
               JOIN doctor_profiles dp ON u.id = dp.user_id
               JOIN specialties s ON dp.specialty_id = s.id
               WHERE u.role = 'doctor' AND u.status = 'approved'`;
    const params = [];
    if (q) {
        sql += ' AND u.full_name LIKE ?';
        params.push(`%${q}%`);
    }
    if (city) {
        sql += ' AND u.city = ?';
        params.push(city);
    }
    try {
        const [doctors] = await db.query(sql, params);
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ error: 'Failed to search doctors.' });
    }
};

exports.getCityPageData = async (req, res) => {
    const { city } = req.params;
    const formattedCity = city.charAt(0).toUpperCase() + city.slice(1);

    try {
        // MODIFICATION 1: Fetch ALL specialties, not just those in the city.
        const [specialties] = await db.query(
            `SELECT id, name FROM specialties ORDER BY name ASC`
        );

        // Fetch a list of top hospitals in that city (no change here)
        const [hospitals] = await db.query(
            `SELECT id, name FROM hospitals WHERE city = ? ORDER BY name ASC LIMIT 10`,
            [formattedCity]
        );
        
        // MODIFICATION 2: Fetch ALL conditions.
        const [conditions] = await db.query(
            `SELECT id, name, specialty_id FROM conditions ORDER BY name ASC`
        );

        
        const [doctorsInCity] = await db.query(
            `SELECT u.id, u.full_name, dp.area, s.name as specialty_name
             FROM users u
             JOIN doctor_profiles dp ON u.id = dp.user_id
             JOIN specialties s ON dp.specialty_id = s.id
             WHERE u.city = ? AND u.status = 'approved' AND dp.area IS NOT NULL AND dp.area != ''
             ORDER BY dp.area, u.full_name`,
            [formattedCity]
        );

        res.json({
            cityName: formattedCity,
            allSpecialties: specialties,
            topHospitals: hospitals,
            allConditions: conditions,
            doctorsByArea: doctorsInCity, // <-- Send the new data
        });


    } catch (error) {
        console.error("Get City Page Data Error:", error);
        res.status(500).json({ error: 'Failed to fetch city page data.' });
    }
};

exports.findDoctorsByCityAndSpecialty = async (req, res) => {
    const { citySlug, specialtySlug } = req.params;
    const { gender, consultationType, minFee, maxFee } = req.query; // New filters from query string

    const formattedCity = citySlug.charAt(0).toUpperCase() + citySlug.slice(1);
    const formattedSpecialty = specialtySlug.replace(/-/g, ' ');

    let sql = `
        SELECT u.id, u.full_name, u.gender, s.name as specialty_name, dp.*, u.city
        FROM users u
        JOIN doctor_profiles dp ON u.id = dp.user_id
        JOIN specialties s ON dp.specialty_id = s.id
        WHERE LOWER(u.city) = ? 
          AND LOWER(s.name) LIKE ? 
          AND u.status = 'approved'
    `;
    const params = [citySlug, `%${formattedSpecialty}%`];

    // Add filters dynamically to the SQL query
    if (gender) {
        sql += ' AND u.gender = ?';
        params.push(gender);
    }
    if (consultationType === 'video') {
        sql += ' AND dp.offers_video_consultation = TRUE';
    }
    if (consultationType === 'clinic') {
        sql += ' AND dp.offers_in_clinic_appointment = TRUE';
    }
    if (minFee) {
        sql += ' AND dp.consultation_fee >= ?';
        params.push(minFee);
    }
    if (maxFee) {
        sql += ' AND dp.consultation_fee <= ?';
        params.push(maxFee);
    }

    try {
        const [doctors] = await db.query(sql, params);
        res.json({ doctors, specialtyName: formattedSpecialty, cityName: formattedCity });
    } catch (error) {
        console.error("Find by City/Specialty Error:", error);
        res.status(500).json({ error: 'Failed to find doctors.' });
    }
};