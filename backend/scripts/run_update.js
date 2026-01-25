const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/database');

const run = async () => {
    try {
        const sqlPath = path.join(__dirname, 'update_users.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        console.log('🚀 Running update_users.sql...');

        await pool.query(sql);

        console.log('✅ Users updated successfully!');
    } catch (err) {
        console.error('❌ Error updating users:', err);
    } finally {
        await pool.end();
    }
};

run();
