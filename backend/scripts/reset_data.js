const { query, pool } = require('../src/config/database');

async function resetData() {
    try {
        console.log('🗑️  Starting data reset for new year...');

        // Truncate tables
        // RESTART IDENTITY: Resets sequences (IDs start from 1)
        // CASCADE: Deletes dependent rows (though we list them all)
        await query('TRUNCATE TABLE order_items, order_history, orders RESTART IDENTITY CASCADE');

        console.log('✅ All orders, items, and history have been deleted.');
        console.log('✅ Stats have been reset to zero.');
        console.log('✅ Ready for new year!');
    } catch (error) {
        console.error('❌ Error resetting data:', error);
    } finally {
        await pool.end();
    }
}

resetData();
