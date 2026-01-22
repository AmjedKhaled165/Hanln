const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
    user: 'hala_user',
    host: 'localhost',
    database: 'halan',
    password: 'hala123',
    port: 5432,
});

const seedDatabase = async () => {
    try {
        console.log('🌱 Starting database seeding...');

        // 1. Reset Schema (Drop table to ensure correct structure)
        await pool.query('DROP TABLE IF EXISTS users CASCADE');
        console.log('⚠️  Dropped existing users table');

        // 2. Create Users Table matching Backend Code + Email
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                uuid UUID DEFAULT gen_random_uuid(),
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(255) UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                name_ar VARCHAR(100) NOT NULL,
                phone VARCHAR(20),
                role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'supervisor', 'courier', 'customer')),
                supervisor_id INTEGER REFERENCES users(id),
                is_active BOOLEAN DEFAULT true,
                is_available BOOLEAN DEFAULT false,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // 3. User Data List
        const users = [
            { id: 1, name: 'Owner', username: 'owner_boss', email: 'owner@halan.com', pass: 'Owner#Hala2026', role: 'owner', phone: null },
            { id: 2, name: 'حاتم علي', username: 'hatem_admin', email: 'hatem.a@halan.com', pass: 'Hatem!Admin789', role: 'supervisor', phone: null },
            { id: 3, name: 'حسين فهمي', username: 'hussein_admin', email: 'hussein.f@halan.com', pass: 'Hussein!Admin456', role: 'supervisor', phone: null },
            { id: 4, name: 'أشرف عبد الباقي', username: 'ashraf_admin', email: 'ashraf.a@halan.com', pass: 'Ashraf!Admin123', role: 'supervisor', phone: null },
            { id: 5, name: 'محمد هنيدي', username: 'mohamed_admin', email: 'm.henedi@halan.com', pass: 'Mohamed!Admin000', role: 'supervisor', phone: null },
            { id: 6, name: 'عمر خالد', username: 'omar_01', email: 'omar.k@courier.com', pass: 'Omar@Ride2026', role: 'courier', phone: '0501111111' },
            { id: 7, name: 'ياسين إبراهيم', username: 'yassin_02', email: 'yassin.i@courier.com', pass: 'Yassin@Ride2026', role: 'courier', phone: '0502222222' },
            { id: 8, name: 'حمزة يوسف', username: 'hamza_03', email: 'hamza.y@courier.com', pass: 'Hamza@Ride2026', role: 'courier', phone: '0503333333' },
            { id: 9, name: 'زياد منصور', username: 'ziad_04', email: 'ziad.m@courier.com', pass: 'Ziad@Ride2026', role: 'courier', phone: '0504444444' },
            { id: 10, name: 'سيف الدين', username: 'seif_05', email: 'seif.d@courier.com', pass: 'Seif@Ride2026', role: 'courier', phone: '0505555555' },
            { id: 11, name: 'آدم نور', username: 'adam_06', email: 'adam.n@courier.com', pass: 'Adam@Ride2026', role: 'courier', phone: '0506666666' },
            { id: 12, name: 'يحيى زكريا', username: 'yehia_07', email: 'yehia.z@courier.com', pass: 'Yehia@Ride2026', role: 'courier', phone: '0507777777' },
            { id: 13, name: 'بلال مؤمن', username: 'belal_08', email: 'belal.m@courier.com', pass: 'Belal@Ride2026', role: 'courier', phone: '0508888888' },
            { id: 14, name: 'أنس جابر', username: 'anas_09', email: 'anas.j@courier.com', pass: 'Anas@Ride2026', role: 'courier', phone: '0509999999' },
            { id: 15, name: 'مروان عيسى', username: 'marwan_10', email: 'marwan.e@courier.com', pass: 'Marwan@Ride2026', role: 'courier', phone: '0510000000' },
        ];

        for (const user of users) {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(user.pass, salt);

            // Provide default phone if null, as phone matches regex in validation normally, 
            // but here we are direct inserting. For supervisors, maybe random phone.
            const phone = user.phone || `059${Math.floor(1000000 + Math.random() * 9000000)}`;

            await pool.query(`
                INSERT INTO users (username, password_hash, name_ar, email, phone, role)
                VALUES ($1, $2, $3, $4, $5, $6)
            `, [user.username, hashedPassword, user.name, user.email, phone, user.role]);
            console.log(`✅ Created ${user.role}: ${user.username}`);
        }

        console.log('✨ Seeding completed successfully!');
    } catch (error) {
        console.error('❌ Seeding failed:', error);
    } finally {
        await pool.end();
    }
};

seedDatabase();
