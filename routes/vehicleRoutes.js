const express = require('express');
const router = express.Router();
const pool = require('../db');

// Get all vehicles
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.vehicle_id, v.vehicle_number, v.type AS vehicle_type, o.name AS owner_name
      FROM vehicles v
      JOIN owners o ON v.owner_id = o.owner_id
      ORDER BY v.vehicle_id;
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Get Vehicles Error:', err);
    res.status(500).json({ error: 'Server error while fetching vehicles' });
  }
});

// Add a new vehicle
router.post('/', async (req, res) => {
  try {
    const { owner_id, vehicle_number, type } = req.body;

    // Check owner exists
    const ownerCheck = await pool.query('SELECT * FROM owners WHERE owner_id = $1', [owner_id]);
    if (ownerCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Owner not found' });
    }

    const result = await pool.query(
      'INSERT INTO vehicles (owner_id, vehicle_number, type) VALUES ($1, $2, $3) RETURNING *',
      [owner_id, vehicle_number, type]
    );
    res.json({ message: 'Vehicle added successfully!', vehicle: result.rows[0] });
  } catch (err) {
    console.error('Add Vehicle Error:', err);
    res.status(500).json({ error: 'Server error while adding vehicle' });
  }
});

// Update a vehicle
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { owner_id, vehicle_number, type } = req.body;
    await pool.query(
      'UPDATE vehicles SET owner_id = $1, vehicle_number = $2, type = $3 WHERE vehicle_id = $4',
      [owner_id, vehicle_number, type, id]
    );
    res.json({ message: 'Vehicle updated successfully!' });
  } catch (err) {
    console.error('Update Vehicle Error:', err);
    res.status(500).json({ error: 'Server error while updating vehicle' });
  }
});

// Delete a vehicle safely
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if vehicle has parking records
    const check = await pool.query(
      'SELECT * FROM parking_records WHERE vehicle_id = $1',
      [id]
    );

    if (check.rows.length > 0) {
      return res.status(400).json({ message: 'Cannot delete vehicle: it has parking history.' });
    }

    // Safe to delete
    await pool.query('DELETE FROM vehicles WHERE vehicle_id = $1', [id]);
    res.json({ message: 'Vehicle deleted successfully!' });
  } catch (err) {
    console.error('Delete Vehicle Error:', err);
    res.status(500).json({ error: 'Server error while deleting vehicle' });
  }
});

module.exports = router;
