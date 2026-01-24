const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

// Set email for owner account
pool.query("UPDATE users SET email = 'fake1987624@gmail.com' WHERE id = 1")
    .then(() => {
        console.log('Email set for owner account: fake1987624@gmail.com');
        pool.end();
    })
    .catch(e => {
        console.error('Error:', e.message);
        pool.end();
    });
