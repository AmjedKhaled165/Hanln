const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/database');

const users = [
    { username: 'halan', password: 'Halan#2026', name_ar: 'حالا', phone: '01012345678', email: 'halan@halan.com', role: 'owner' },
    { username: 'hatem', password: 'Hatem#2026', name_ar: 'حاتم', phone: '01122334455', email: 'hatem@halan.com', role: 'supervisor' },
    { username: 'hussein', password: 'Hussein#2026', name_ar: 'حسين', phone: '01277889900', email: 'hussein@halan.com', role: 'supervisor' },
    { username: 'ashraf', password: 'Ashraf#2026', name_ar: 'أشرف', phone: '01555667788', email: 'ashraf@halan.com', role: 'supervisor' },
    { username: 'mohamed', password: 'Mohamed#2026', name_ar: 'محمد', phone: '01099887766', email: 'mohamed@halan.com', role: 'supervisor' },
    { username: 'omar', password: 'Omar#2026', name_ar: 'عمر', phone: '01144556622', email: 'omar@courier.com', role: 'courier' },
    { username: 'yassin', password: 'Yassin#2026', name_ar: 'ياسين', phone: '01288990011', email: 'yassin@courier.com', role: 'courier' },
    { username: 'hamza', password: 'Hamza@Ride2026', name_ar: 'حمزة', phone: '01066778899', email: 'hamza@courier.com', role: 'courier' },
    { username: 'ziad', password: 'Ziad#2026', name_ar: 'زياد', phone: '01500112233', email: 'ziad@courier.com', role: 'courier' },
    { username: 'seif', password: 'Seif#2026', name_ar: 'سيف', phone: '01122112233', email: 'seif@courier.com', role: 'courier' },
    { username: 'adam', password: 'Adam#2026', name_ar: 'آدم', phone: '01233445566', email: 'adam@courier.com', role: 'courier' },
    { username: 'yehia', password: 'Yehia#2026', name_ar: 'يحيى', phone: '01044332211', email: 'yehia@courier.com', role: 'courier' },
    { username: 'belal', password: 'Belal#2026', name_ar: 'بلال', phone: '01555443322', email: 'belal@courier.com', role: 'courier' },
    { username: 'anas', password: 'Anas#2026', name_ar: 'أنس', phone: '01199880077', email: 'anas@courier.com', role: 'courier' },
    { username: 'marwan', password: 'Marwan#2026', name_ar: 'مروان', phone: '01200998877', email: 'marwan@courier.com', role: 'courier' }
];

const updateUsers = async () => {
    console.log('🚀 Starting user update with password hashing...');

    try {
        for (const user of users) {
            console.log(`Processing ${user.username}...`);
            const salt = await bcrypt.genSalt(10);
            const hash = await bcrypt.hash(user.password, salt);

            const query = `
                INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
                VALUES ($1, $2, $3, $4, $5, $6, true, true)
                ON CONFLICT (username) DO UPDATE SET
                    name_ar = EXCLUDED.name_ar,
                    phone = EXCLUDED.phone,
                    email = EXCLUDED.email,
                    password_hash = EXCLUDED.password_hash;
            `;

            await pool.query(query, [
                user.username,
                hash,
                user.name_ar,
                user.phone,
                user.email,
                user.role
            ]);
        }
        console.log('✅ All users updated successfully with new passwords!');
    } catch (err) {
        console.error('❌ Error updating users:', err);
    } finally {
        await pool.end();
    }
};

updateUsers();
