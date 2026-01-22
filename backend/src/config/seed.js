/**
 * Database Seed Script
 * Creates initial users with proper bcrypt password hashes
 * 
 * Run this AFTER creating the database:
 * 1. Create database: createdb hala_db
 * 2. Run schema: psql -d hala_db -f src/config/schema.sql
 * 3. Run seed: node src/config/seed.js
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    database: process.env.DB_NAME || 'hala_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
});

const users = [
    {
        username: 'admin',
        password: 'admin123',
        name_ar: 'مدير النظام',
        phone: '+201000000000',
        role: 'owner',
    },
    {
        username: 'supervisor1',
        password: 'super123',
        name_ar: 'مشرف أول',
        phone: '+201111111111',
        role: 'supervisor',
    },
    {
        username: 'courier1',
        password: 'courier123',
        name_ar: 'سائق توصيل',
        phone: '+201222222222',
        role: 'courier',
        supervisor_id: 2, // Will be linked to supervisor1
    },
];

async function seed() {
    console.log('🌱 Starting database seed...\n');

    try {
        // Clear existing users (optional - comment out if you want to preserve data)
        await pool.query('DELETE FROM courier_locations');
        await pool.query('DELETE FROM order_history');
        await pool.query('DELETE FROM order_items');
        await pool.query('DELETE FROM orders');
        await pool.query('DELETE FROM users');
        console.log('🗑️  Cleared existing data\n');

        // Insert users
        let supervisorId = null;
        for (const user of users) {
            const salt = await bcrypt.genSalt(10);
            const password_hash = await bcrypt.hash(user.password, salt);

            // For courier, use the stored supervisorId
            const supId = user.role === 'courier' ? supervisorId : null;

            const result = await pool.query(
                `INSERT INTO users (username, password_hash, name_ar, phone, role, supervisor_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, username, name_ar, role`,
                [user.username, password_hash, user.name_ar, user.phone, user.role, supId]
            );

            // Store supervisor ID for later
            if (user.role === 'supervisor') {
                supervisorId = result.rows[0].id;
            }

            console.log(`✅ Created ${user.role}: ${user.username} (password: ${user.password})`);
        }

        console.log('\n========================================');
        console.log('🎉 Seed completed successfully!\n');
        console.log('Test accounts:');
        console.log('┌──────────────┬──────────────┬────────────┐');
        console.log('│ Username     │ Password     │ Role       │');
        console.log('├──────────────┼──────────────┼────────────┤');
        console.log('│ admin        │ admin123     │ Owner      │');
        console.log('│ supervisor1  │ super123     │ Supervisor │');
        console.log('│ courier1     │ courier123   │ Courier    │');
        console.log('└──────────────┴──────────────┴────────────┘');
        console.log('========================================\n');

    } catch (error) {
        console.error('❌ Seed failed:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Make sure PostgreSQL is running and .env is configured correctly.');
        }
    } finally {
        await pool.end();
    }
}

seed();
