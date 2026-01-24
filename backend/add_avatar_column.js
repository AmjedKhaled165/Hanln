const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function addAvatarColumn() {
    try {
        // Check if avatar column exists
        const checkResult = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'users' AND column_name = 'avatar'
        `);

        if (checkResult.rows.length === 0) {
            // Add avatar column (TEXT type to store base64 or URL)
            await pool.query('ALTER TABLE users ADD COLUMN avatar TEXT');
            console.log('Added avatar column to users table');
        } else {
            console.log('Avatar column already exists');
        }

        pool.end();
    } catch (e) {
        console.error('Error:', e.message);
        pool.end();
    }
}

addAvatarColumn();
