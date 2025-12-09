const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',        // your DB username
    host: 'localhost',
    database: 'parking_db',
    password: '2005',        // your DB password
    port: 5432
});

pool.connect()
    .then(() => console.log('✅ Connected to PostgreSQL from db.js'))
   .catch(err => console.error('❌ Connection error:', err));

module.exports = pool;