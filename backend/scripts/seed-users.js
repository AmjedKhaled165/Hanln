const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'halan',
    user: 'hala_user',
    password: 'hala123'
});

const users = [
    { name_ar: 'Owner', username: 'owner_boss', email: 'owner@halan.com', password: 'Owner#Hala2026', role: 'owner', supervisor_id: null },
    { name_ar: 'حاتم علي', username: 'hatem_admin', email: 'hatem.a@halan.com', password: 'Hatem!Admin789', role: 'supervisor', supervisor_id: null },
    { name_ar: 'حسين فهمي', username: 'hussein_admin', email: 'hussein.f@halan.com', password: 'Hussein!Admin456', role: 'supervisor', supervisor_id: null },
    { name_ar: 'أشرف عبد الباقي', username: 'ashraf_admin', email: 'ashraf.a@halan.com', password: 'Ashraf!Admin123', role: 'supervisor', supervisor_id: null },
    { name_ar: 'محمد هنيدي', username: 'mohamed_admin', email: 'm.henedi@halan.com', password: 'Mohamed!Admin000', role: 'supervisor', supervisor_id: null },
    { name_ar: 'عمر خالد', username: 'omar_01', email: 'omar.k@courier.com', password: 'Omar@Ride2026', role: 'courier', supervisor_id: 2 },
    { name_ar: 'ياسين إبراهيم', username: 'yassin_02', email: 'yassin.i@courier.com', password: 'Yassin@Ride2026', role: 'courier', supervisor_id: 2 },
    { name_ar: 'حمزة يوسف', username: 'hamza_03', email: 'hamza.y@courier.com', password: 'Hamza@Ride2026', role: 'courier', supervisor_id: 3 },
    { name_ar: 'زياد منصور', username: 'ziad_04', email: 'ziad.m@courier.com', password: 'Ziad@Ride2026', role: 'courier', supervisor_id: 3 },
    { name_ar: 'سيف الدين', username: 'seif_05', email: 'seif.d@courier.com', password: 'Seif@Ride2026', role: 'courier', supervisor_id: 4 },
    { name_ar: 'آدم نور', username: 'adam_06', email: 'adam.n@courier.com', password: 'Adam@Ride2026', role: 'courier', supervisor_id: 4 },
    { name_ar: 'يحيى زكريا', username: 'yehia_07', email: 'yehia.z@courier.com', password: 'Yehia@Ride2026', role: 'courier', supervisor_id: 5 },
    { name_ar: 'بلال مؤمن', username: 'belal_08', email: 'belal.m@courier.com', password: 'Belal@Ride2026', role: 'courier', supervisor_id: 5 },
    { name_ar: 'أنس جابر', username: 'anas_09', email: 'anas.j@courier.com', password: 'Anas@Ride2026', role: 'courier', supervisor_id: 2 },
    { name_ar: 'مروان عيسى', username: 'marwan_10', email: 'marwan.e@courier.com', password: 'Marwan@Ride2026', role: 'courier', supervisor_id: 3 },
];

async function seedUsers() {
    const client = await pool.connect();
    
    try {
        console.log('🗑️  Deleting existing users...');
        
        // Delete all related data first (foreign key constraints)
        // Try to delete from tables if they exist
        try { await client.query('DELETE FROM courier_locations'); } catch (e) {}
        try { await client.query('DELETE FROM order_items'); } catch (e) {}
        try { await client.query('DELETE FROM orders'); } catch (e) {}
        await client.query('DELETE FROM users');
        
        // Reset the sequence
        await client.query('ALTER SEQUENCE users_id_seq RESTART WITH 1');
        
        console.log('✅ Existing users deleted');
        console.log('👤 Creating new users...\n');
        
        for (const user of users) {
            const salt = await bcrypt.genSalt(10);
            const password_hash = await bcrypt.hash(user.password, salt);
            
            const result = await client.query(
                `INSERT INTO users (username, password_hash, name_ar, phone, role, supervisor_id, is_active, is_available)
                 VALUES ($1, $2, $3, $4, $5, $6, true, true)
                 RETURNING id, username, name_ar, role`,
                [user.username, password_hash, user.name_ar, user.email, user.role, user.supervisor_id]
            );
            
            const created = result.rows[0];
            console.log(`   ✓ ${created.id}. ${created.name_ar} (${created.username}) - ${created.role}`);
        }
        
        console.log('\n🎉 All users created successfully!');
        console.log('\n📋 Summary:');
        console.log('   - 1 Owner');
        console.log('   - 4 Supervisors (مسؤول)');
        console.log('   - 10 Couriers (مندوب)');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        client.release();
        await pool.end();
    }
}

seedUsers();
