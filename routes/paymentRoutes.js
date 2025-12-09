const express = require("express");
const router = express.Router();
const pool = require("../db");

/* ---------------------------------------------------------
   1️⃣ Get all ACTIVE vehicles for payment (exit_time IS NULL)
--------------------------------------------------------- */
router.get("/active", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        pr.record_id,
        v.vehicle_id,
        v.vehicle_number,
        o.name AS owner_name,
        s.slot_number,
        pr.entry_time
      FROM parking_records pr
      JOIN vehicles v ON v.vehicle_id = pr.vehicle_id
      JOIN owners o ON o.owner_id = v.owner_id
      JOIN parking_slots s ON s.slot_id = pr.slot_id
      WHERE pr.exit_time IS NULL
      ORDER BY pr.record_id DESC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching active vehicles:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ---------------------------------------------------------
   2️⃣ Make payment & close parking
--------------------------------------------------------- */
router.post("/", async (req, res) => {
  try {
    const { record_id, amount, method } = req.body;

    if (!record_id || !amount) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // 1. Add payment
    const paymentResult = await pool.query(
      `INSERT INTO payments (amount, method, payment_time)
       VALUES ($1, $2, NOW())
       RETURNING payment_id`,
      [amount, method || "Cash"]
    );

    const payment_id = paymentResult.rows[0].payment_id;

    // 2. Close parking
    await pool.query(
      `UPDATE parking_records
       SET exit_time = NOW(), payment_id = $1
       WHERE record_id = $2`,
      [payment_id, record_id]
    );

    res.json({ message: "Payment successful!" });
  } catch (err) {
    console.error("Payment error:", err);
    res.status(500).json({ error: "Server error while processing payment" });
  }
});

/* ---------------------------------------------------------
   3️⃣ Get all payment history
--------------------------------------------------------- */
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        p.payment_id,
        p.amount,
        p.method,
        p.payment_time,
        v.vehicle_number,
        o.name AS owner_name,
        s.slot_number
      FROM payments p
      JOIN parking_records pr ON pr.payment_id = p.payment_id
      JOIN vehicles v ON v.vehicle_id = pr.vehicle_id
      JOIN owners o ON o.owner_id = v.owner_id
      JOIN parking_slots s ON s.slot_id = pr.slot_id
      ORDER BY p.payment_id DESC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Get Payments Error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
