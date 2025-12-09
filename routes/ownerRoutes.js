const express = require('express');
const router = express.Router();
const pool = require('../db');

// Get all owners
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM owners ORDER BY owner_id'); // fixed table name
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add new owner
router.post('/', async (req, res) => {
  try {
    const { name, phone, email } = req.body;
    await pool.query(
      'INSERT INTO owners (name, phone, email) VALUES ($1, $2, $3)',
      [name, phone, email]
    );
    res.json({ message: 'Owner added successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete owner
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM owners WHERE owner_id = $1', [id]);
    res.json({ message: 'Owner deleted successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update owner
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, email } = req.body;
    await pool.query(
      'UPDATE owners SET name = $1, phone = $2, email = $3 WHERE owner_id = $4',
      [name, phone, email, id]
    );
    res.json({ message: 'Owner updated successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
