const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

const users = [
    { id: 1, name_ar: 'Owner', username: 'owner_boss', email: 'owner@halan.com', password: 'Owner#Hala2026', role: 'owner' },
    { id: 2, name_ar: 'حاتم علي', username: 'hatem_admin', email: 'hatem.a@halan.com', password: 'Hatem!Admin789', role: 'supervisor' },
    { id: 3, name_ar: 'حسين فهمي', username: 'hussein_admin', email: 'hussein.f@halan.com', password: 'Hussein!Admin456', role: 'supervisor' },
    { id: 4, name_ar: 'أشرف عبد الباقي', username: 'ashraf_admin', email: 'ashraf.a@halan.com', password: 'Ashraf!Admin123', role: 'supervisor' },
    { id: 5, name_ar: 'محمد هنيدي', username: 'mohamed_admin', email: 'm.henedi@halan.com', password: 'Mohamed!Admin000', role: 'supervisor' },
    { id: 6, name_ar: 'عمر خالد', username: 'omar_01', email: 'omar.k@courier.com', password: 'Omar@Ride2026', role: 'courier' },
    { id: 7, name_ar: 'ياسين إبراهيم', username: 'yassin_02', email: 'yassin.i@courier.com', password: 'Yassin@Ride2026', role: 'courier' },
    { id: 8, name_ar: 'حمزة يوسف', username: 'hamza_03', email: 'hamza.y@courier.com', password: 'Hamza@Ride2026', role: 'courier' },
    { id: 9, name_ar: 'زياد منصور', username: 'ziad_04', email: 'ziad.m@courier.com', password: 'Ziad@Ride2026', role: 'courier' },
    { id: 10, name_ar: 'سيف الدين', username: 'seif_05', email: 'seif.d@courier.com', password: 'Seif@Ride2026', role: 'courier' },
    { id: 11, name_ar: 'آدم نور', username: 'adam_06', email: 'adam.n@courier.com', password: 'Adam@Ride2026', role: 'courier' },
    { id: 12, name_ar: 'يحيى زكريا', username: 'yehia_07', email: 'yehia.z@courier.com', password: 'Yehia@Ride2026', role: 'courier' },
    { id: 13, name_ar: 'بلال مؤمن', username: 'belal_08', email: 'belal.m@courier.com', password: 'Belal@Ride2026', role: 'courier' },
    { id: 14, name_ar: 'أنس جابر', username: 'anas_09', email: 'anas.j@courier.com', password: 'Anas@Ride2026', role: 'courier' },
    { id: 15, name_ar: 'مروان عيسى', username: 'marwan_10', email: 'marwan.e@courier.com', password: 'Marwan@Ride2026', role: 'courier' },
];

async function resetUsers() {
    try {
        console.log('Deleting existing data...');
        // Delete dependent data first to avoid foreign key constraints
        await pool.query('DELETE FROM order_items');
        await pool.query('DELETE FROM orders');

        console.log('Deleting all existing users...');
        await pool.query('DELETE FROM users');

        console.log('Resetting sequence...');
        await pool.query('ALTER SEQUENCE users_id_seq RESTART WITH 1');

        console.log('Creating new users...');
        for (const user of users) {
            const salt = await bcrypt.genSalt(10);
            const password_hash = await bcrypt.hash(user.password, salt);

            await pool.query(
                `INSERT INTO users (username, password_hash, name_ar, email, role, is_active, is_available) 
                 VALUES ($1, $2, $3, $4, $5, true, true)`,
                [user.username, password_hash, user.name_ar, user.email, user.role]
            );
            console.log(`  Created: ${user.username} (${user.email})`);
        }

        console.log('\nAll users created successfully!');
        console.log('\nYou can now login with:');
        console.log('  Owner: owner_boss / owner@halan.com - Password: Owner#Hala2026');

        pool.end();
    } catch (e) {
        console.error('Error:', e.message);
        pool.end();
    }
}

resetUsers();
