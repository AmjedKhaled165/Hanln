const { pool } = require('../src/config/database');

const usernamesToDelete = [
    'owner_boss',
    'hatem_admin',
    'hussein_admin',
    'ashraf_admin',
    'mohamed_admin',
    'omar_01',
    'yassin_02',
    'hamza_03',
    'ziad_04',
    'seif_05',
    'adam_06',
    'yehia_07',
    'belal_08',
    'anas_09',
    'marwan_10'
];

const run = async () => {
    try {
        console.log('🗑️ Starting cleanup of old users...');

        const queryText = 'SELECT id, username FROM users WHERE username = ANY($1)';
        const res = await pool.query(queryText, [usernamesToDelete]);

        if (res.rows.length === 0) {
            console.log('✅ No old users found to delete.');
            return;
        }

        const ids = res.rows.map(r => r.id);
        console.log(`📍 Found ${ids.length} users to delete.`);

        console.log('🔄 Cleaning up dependencies...');

        // Helper to run query safely
        const safeQuery = async (query, params, name) => {
            try {
                await pool.query(query, params);
                console.log(`   - ${name} updated`);
            } catch (e) {
                console.log(`   ⚠️ ${name} update failed (possibly table missing): ${e.message}`);
            }
        };

        await safeQuery('UPDATE order_history SET changed_by = NULL WHERE changed_by = ANY($1)', [ids], 'order_history');
        await safeQuery('UPDATE orders SET courier_id = NULL WHERE courier_id = ANY($1)', [ids], 'orders (courier)');
        await safeQuery('UPDATE orders SET supervisor_id = NULL WHERE supervisor_id = ANY($1)', [ids], 'orders (supervisor)');
        await safeQuery('UPDATE users SET supervisor_id = NULL WHERE supervisor_id = ANY($1)', [ids], 'users (supervisor)');
        await safeQuery('DELETE FROM courier_locations WHERE courier_id = ANY($1)', [ids], 'courier_locations');

        console.log('❌ Deleting users...');
        const deleteRes = await pool.query('DELETE FROM users WHERE id = ANY($1)', [ids]);

        console.log(`✅ Successfully deleted ${deleteRes.rowCount} users.`);

    } catch (err) {
        console.error('❌ Error deleting users:', err);
    } finally {
        await pool.end();
    }
};

run();
