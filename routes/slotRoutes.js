const express = require('express');
const router = express.Router();
const pool = require('../db');

// ---------------- LOAD ALL SLOTS ----------------
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM parking_slots ORDER BY slot_id ASC');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error fetching slots' });
    }
});

// ---------------- ADD SLOT ----------------
router.post('/', async (req, res) => {
    const { slot_number } = req.body;
    try {
        await pool.query(
            'INSERT INTO parking_slots (slot_number, is_available) VALUES ($1, true)',
            [slot_number]
        );
        res.json({ message: 'Slot added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error adding slot' });
    }
});

// ---------------- UPDATE SLOT ----------------
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { is_available } = req.body;
    try {
        await pool.query('UPDATE parking_slots SET is_available=$1 WHERE slot_id=$2', [is_available, id]);
        res.json({ message: 'Slot updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error updating slot' });
    }
});

// ---------------- DELETE SLOT ----------------
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM parking_slots WHERE slot_id=$1', [id]);
        res.json({ message: 'Slot deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error deleting slot' });
    }
});

// ---------------- AVAILABLE SLOTS ----------------
router.get('/available-slots', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM parking_slots WHERE is_available=true ORDER BY slot_id ASC');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error fetching available slots' });
    }
});

// ---------------- PARK VEHICLE ----------------
router.post('/park', async (req, res) => {
    const { vehicle_id, slot_id } = req.body;
    try {
        // Check slot availability
        const slotRes = await pool.query('SELECT * FROM parking_slots WHERE slot_id=$1', [slot_id]);
        const slot = slotRes.rows[0];
        if (!slot.is_available) return res.json({ message: 'Slot is not available' });

        // Create parking record
        await pool.query(
            'INSERT INTO parking_records (vehicle_id, slot_id, entry_time) VALUES ($1, $2, NOW())',
            [vehicle_id, slot_id]
        );

        // Mark slot as occupied
        await pool.query('UPDATE parking_slots SET is_available=false WHERE slot_id=$1', [slot_id]);

        res.json({ message: 'Vehicle parked successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error parking vehicle' });
    }
});

// ---------------- EXIT VEHICLE (automatic payment) ----------------
router.post('/exit', async (req, res) => {
    const { vehicle_id } = req.body;
    try {
        // Find active parking record
        const recordRes = await pool.query(
            'SELECT * FROM parking_records WHERE vehicle_id=$1 AND exit_time IS NULL',
            [vehicle_id]
        );
        if (recordRes.rows.length === 0) return res.status(400).json({ error: 'Vehicle is not parked' });
        const record = recordRes.rows[0];

        const exitTime = new Date();
        const entryTime = new Date(record.entry_time);
        const totalHours = Math.ceil((exitTime - entryTime) / (1000 * 60 * 60)); // round up
        const ratePerHour = 50;
        const totalAmount = totalHours * ratePerHour;

        // Create payment
        const paymentRes = await pool.query(
            'INSERT INTO payments (amount, method, payment_time) VALUES ($1, $2, NOW()) RETURNING payment_id',
            [totalAmount, 'Cash']
        );
        const paymentId = paymentRes.rows[0].payment_id;

        // Update parking record
        await pool.query(
            'UPDATE parking_records SET exit_time=$1, total_hours=$2, total_amount=$3, payment_id=$4 WHERE record_id=$5',
            [exitTime, totalHours, totalAmount, paymentId, record.record_id]
        );

        // Free the slot
        await pool.query('UPDATE parking_slots SET is_available=true WHERE slot_id=$1', [record.slot_id]);

        res.json({ message: 'Vehicle exited successfully', total_hours: totalHours, total_amount: totalAmount });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error exiting vehicle' });
    }
});

// ---------------- PARKING RECORDS ----------------
// ---------------- PARKING RECORDS ----------------
router.get('/parking-records', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                pr.record_id,
                v.vehicle_number,
                s.slot_number,
                pr.entry_time,
                pr.exit_time,
                pr.total_hours,
                pr.total_amount
            FROM parking_records pr
            JOIN vehicles v ON v.vehicle_id = pr.vehicle_id
            JOIN parking_slots s ON s.slot_id = pr.slot_id
            ORDER BY pr.record_id DESC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error fetching parking records' });
    }
});


module.exports = router;
