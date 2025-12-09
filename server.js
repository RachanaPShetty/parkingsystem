const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));  

// Test route
app.get('/', (req, res) => {
  res.send('🚗 Parking Management System API is running!');
});

// Import routes
const ownerRoutes = require('./routes/ownerRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const slotRoutes = require('./routes/slotRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

// Parking routes (includes park + exit)
const parkRoutes = require('./routes/parkRoutes');
app.use('/api/parking', parkRoutes);

// Use routes
app.use('/api/owners', ownerRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/payments', paymentRoutes);

const port = 5000;
app.listen(port, () => console.log(`🚀 Server running on port ${port}`));
