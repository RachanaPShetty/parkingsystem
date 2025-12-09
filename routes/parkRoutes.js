const express = require('express');
const router = express.Router();
const pool = require('../db');

/* ---------------------------------------------------------
   1️⃣ GET AVAILABLE SLOTS
--------------------------------------------------------- */
router.get('/available-slots', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM parking_slots WHERE is_available = true"
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Available Slots Error:", error);
    res.status(500).json({ error: "Server error while fetching slots" });
  }
});

/* ---------------------------------------------------------
   2️⃣ PARK VEHICLE
--------------------------------------------------------- */
router.post('/park', async (req, res) => {
  try {
    let { vehicle_id, slot_id } = req.body;

    // Convert to integers (in case front-end sends strings)
    vehicle_id = parseInt(vehicle_id);
    slot_id = parseInt(slot_id);

    if (!vehicle_id || !slot_id) {
      return res.status(400).json({ message: "vehicle_id and slot_id are required" });
    }

    // Check if vehicle exists
    const vehicleCheck = await pool.query(
      "SELECT * FROM vehicle WHERE vehicle_id = $1",
      [vehicle_id]
    );
    if (vehicleCheck.rows.length === 0) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    // Check if slot exists and is available
    const slotCheck = await pool.query(
      "SELECT * FROM parking_slots WHERE slot_id = $1",
      [slot_id]
    );
    if (slotCheck.rows.length === 0) {
      return res.status(404).json({ message: "Slot not found" });
    }
    if (!slotCheck.rows[0].is_available) {
      return res.status(400).json({ message: "Slot is already occupied" });
    }

    // Insert parking record first (to avoid race condition)
    const result = await pool.query(
      `INSERT INTO parking_records (vehicle_id, slot_id, entry_time)
       VALUES ($1, $2, NOW())
       RETURNING *`,
      [vehicle_id, slot_id]
    );

    // Mark slot as occupied
    await pool.query(
      "UPDATE parking_slots SET is_available = false WHERE slot_id = $1",
      [slot_id]
    );

    res.status(201).json({
      message: "Vehicle parked successfully!",
      record: result.rows[0],
    });

  } catch (error) {
    console.error("Park API Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});

/* ---------------------------------------------------------
   3️⃣ EXIT VEHICLE (calculate time & payment)
--------------------------------------------------------- */
router.post('/exit', async (req, res) => {
  try {
    let { vehicle_id } = req.body;
    vehicle_id = parseInt(vehicle_id);

    if (!vehicle_id) {
      return res.status(400).json({ message: "vehicle_id is required" });
    }

    // Find active parking record
    const active = await pool.query(
      `SELECT * FROM parking_records
       WHERE vehicle_id = $1 AND exit_time IS NULL
       ORDER BY record_id DESC
       LIMIT 1`,
      [vehicle_id]
    );

    if (active.rows.length === 0) {
      return res.status(404).json({ message: "Vehicle is not currently parked" });
    }

    const record = active.rows[0];

    // Calculate total hours parked
    const exitTime = new Date();
    const entryTime = new Date(record.entry_time);
    const hours = Math.ceil((exitTime - entryTime) / (1000 * 60 * 60));

    const rate = 20; // ₹20 per hour
    const amount = hours * rate;

    // Insert payment record linked to parking record
    const payment = await pool.query(
      `INSERT INTO payments (record_id, amount, payment_time)
       VALUES ($1, $2, NOW())
       RETURNING payment_id`,
      [record.record_id, amount]
    );

    const payment_id = payment.rows[0].payment_id;

    // Update parking record
    await pool.query(
      `UPDATE parking_records
       SET exit_time = NOW(),
           total_hours = $1,
           payment_id = $2
       WHERE record_id = $3`,
      [hours, payment_id, record.record_id]
    );

    // Free the slot
    await pool.query(
      "UPDATE parking_slots SET is_available = true WHERE slot_id = $1",
      [record.slot_id]
    );

    res.json({
      message: "Vehicle exited successfully!",
      total_hours: hours,
      total_amount: amount
    });

  } catch (error) {
    console.error("Exit API Error:", error);
    res.status(500).json({ error: "Server error while exiting vehicle", details: error.message });
  }
});

module.exports = router;
