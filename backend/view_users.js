const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

pool.query('SELECT id, username, name_ar, role, is_active FROM users ORDER BY id')
    .then(r => {
        console.log('Users in database:');
        r.rows.forEach(user => {
            console.log(`  ID: ${user.id} | Username: ${user.username} | Name: ${user.name_ar} | Role: ${user.role} | Active: ${user.is_active}`);
        });
        pool.end();
    })
    .catch(e => {
        console.error('Error:', e.message);
        pool.end();
    });
