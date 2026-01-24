const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function addEmailColumn() {
    try {
        // Check if email column exists
        const checkResult = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'users' AND column_name = 'email'
        `);

        if (checkResult.rows.length === 0) {
            // Add email column
            await pool.query('ALTER TABLE users ADD COLUMN email VARCHAR(255)');
            console.log('Added email column to users table');
        } else {
            console.log('Email column already exists');
        }

        pool.end();
    } catch (e) {
        console.error('Error:', e.message);
        pool.end();
    }
}

addEmailColumn();
