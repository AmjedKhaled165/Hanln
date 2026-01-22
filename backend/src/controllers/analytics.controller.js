const { query } = require('../config/database');

/**
 * Get dashboard summary
 * GET /api/analytics/dashboard
 */
const getDashboard = async (req, res, next) => {
    try {
        const supervisorFilter = req.user.role === 'supervisor' ? 'AND supervisor_id = $1' : '';
        const params = req.user.role === 'supervisor' ? [req.user.id] : [];

        // Get order counts by status
        const statusCounts = await query(
            `SELECT status, COUNT(*) as count
       FROM orders
       WHERE 1=1 ${supervisorFilter}
       GROUP BY status`,
            params
        );

        // Get today's orders count
        const todayOrders = await query(
            `SELECT COUNT(*) as count
       FROM orders
       WHERE DATE(created_at) = CURRENT_DATE ${supervisorFilter}`,
            params
        );

        // Get active couriers count
        let couriersQuery = `
      SELECT 
        COUNT(*) FILTER (WHERE is_available = true) as available,
        COUNT(*) FILTER (WHERE is_available = false) as unavailable,
        COUNT(*) as total
      FROM users WHERE role = 'courier' AND is_active = true
    `;
        if (req.user.role === 'supervisor') {
            couriersQuery += ' AND supervisor_id = $1';
        }
        const courierCounts = await query(couriersQuery, params);

        // Get recent orders
        const recentOrders = await query(
            `SELECT o.id, o.order_number, o.customer_name, o.status, o.total, o.created_at,
              c.name_ar as courier_name
       FROM orders o
       LEFT JOIN users c ON o.courier_id = c.id
       WHERE 1=1 ${supervisorFilter}
       ORDER BY o.created_at DESC
       LIMIT 10`,
            params
        );

        // Revenue today
        const todayRevenue = await query(
            `SELECT COALESCE(SUM(delivery_fee), 0) as total
       FROM orders
       WHERE status = 'delivered' AND DATE(delivered_at) = CURRENT_DATE ${supervisorFilter}`,
            params
        );

        res.json({
            success: true,
            data: {
                orders: {
                    by_status: statusCounts.rows.reduce((acc, row) => {
                        acc[row.status] = parseInt(row.count);
                        return acc;
                    }, {}),
                    today: parseInt(todayOrders.rows[0].count),
                },
                couriers: {
                    available: parseInt(courierCounts.rows[0].available) || 0,
                    unavailable: parseInt(courierCounts.rows[0].unavailable) || 0,
                    total: parseInt(courierCounts.rows[0].total) || 0,
                },
                recent_orders: recentOrders.rows,
                revenue_today: parseFloat(todayRevenue.rows[0].total) || 0,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get order statistics
 * GET /api/analytics/orders?period=daily|weekly|monthly
 */
const getOrderStats = async (req, res, next) => {
    try {
        const { period = 'daily', start_date, end_date } = req.query;
        const supervisorFilter = req.user.role === 'supervisor' ? 'AND supervisor_id = $1' : '';
        const params = req.user.role === 'supervisor' ? [req.user.id] : [];

        let dateFormat, dateRange;
        switch (period) {
            case 'monthly':
                dateFormat = 'YYYY-MM';
                dateRange = "created_at >= NOW() - INTERVAL '12 months'";
                break;
            case 'weekly':
                dateFormat = 'IYYY-IW';
                dateRange = "created_at >= NOW() - INTERVAL '12 weeks'";
                break;
            default: // daily
                dateFormat = 'YYYY-MM-DD';
                dateRange = "created_at >= NOW() - INTERVAL '30 days'";
        }

        if (start_date && end_date) {
            params.push(start_date, end_date);
            const startParam = params.length - 1;
            dateRange = `created_at >= $${startParam} AND created_at <= $${startParam + 1}`;
        }

        const stats = await query(
            `SELECT 
        TO_CHAR(created_at, '${dateFormat}') as period,
        COUNT(*) as total_orders,
        COUNT(*) FILTER (WHERE status = 'delivered') as delivered,
        COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled,
        COALESCE(SUM(delivery_fee) FILTER (WHERE status = 'delivered'), 0) as revenue
       FROM orders
       WHERE ${dateRange} ${supervisorFilter}
       GROUP BY TO_CHAR(created_at, '${dateFormat}')
       ORDER BY period ASC`,
            params
        );

        // Calculate totals
        const totals = await query(
            `SELECT 
        COUNT(*) as total_orders,
        COUNT(*) FILTER (WHERE status = 'delivered') as delivered,
        COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled,
        COALESCE(SUM(delivery_fee) FILTER (WHERE status = 'delivered'), 0) as revenue,
        ROUND(AVG(EXTRACT(EPOCH FROM (delivered_at - created_at))/60) FILTER (WHERE status = 'delivered'), 2) as avg_delivery_time_minutes
       FROM orders
       WHERE ${dateRange} ${supervisorFilter}`,
            params
        );

        res.json({
            success: true,
            data: {
                period,
                stats: stats.rows,
                totals: totals.rows[0],
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get courier performance metrics
 * GET /api/analytics/couriers
 */
const getCourierStats = async (req, res, next) => {
    try {
        const supervisorFilter = req.user.role === 'supervisor' ? 'AND u.supervisor_id = $1' : '';
        const params = req.user.role === 'supervisor' ? [req.user.id] : [];

        const stats = await query(
            `SELECT 
        u.id,
        u.name_ar,
        u.phone,
        u.is_available,
        COUNT(o.id) as total_orders,
        COUNT(o.id) FILTER (WHERE o.status = 'delivered') as delivered,
        COUNT(o.id) FILTER (WHERE o.status = 'cancelled') as cancelled,
        COALESCE(SUM(o.delivery_fee) FILTER (WHERE o.status = 'delivered'), 0) as total_revenue,
        ROUND(AVG(EXTRACT(EPOCH FROM (o.delivered_at - o.assigned_at))/60) FILTER (WHERE o.status = 'delivered'), 2) as avg_delivery_time,
        COUNT(o.id) FILTER (WHERE o.status IN ('assigned', 'picked_up', 'out_for_delivery')) as active_orders
       FROM users u
       LEFT JOIN orders o ON u.id = o.courier_id AND o.created_at >= NOW() - INTERVAL '30 days'
       WHERE u.role = 'courier' AND u.is_active = true ${supervisorFilter}
       GROUP BY u.id, u.name_ar, u.phone, u.is_available
       ORDER BY delivered DESC`,
            params
        );

        res.json({
            success: true,
            data: stats.rows,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get revenue breakdown
 * GET /api/analytics/revenue
 */
const getRevenueStats = async (req, res, next) => {
    try {
        const { period = 'monthly' } = req.query;

        // Revenue by supervisor
        const bySupervisor = await query(
            `SELECT 
        u.id as supervisor_id,
        u.name_ar as supervisor_name,
        COUNT(o.id) as total_orders,
        COALESCE(SUM(o.delivery_fee), 0) as total_revenue
       FROM users u
       LEFT JOIN orders o ON u.id = o.supervisor_id AND o.status = 'delivered'
       WHERE u.role = 'supervisor' AND u.is_active = true
       GROUP BY u.id, u.name_ar
       ORDER BY total_revenue DESC`
        );

        // Revenue by period
        let dateFormat;
        switch (period) {
            case 'yearly':
                dateFormat = 'YYYY';
                break;
            case 'monthly':
                dateFormat = 'YYYY-MM';
                break;
            default:
                dateFormat = 'YYYY-MM-DD';
        }

        const byPeriod = await query(
            `SELECT 
        TO_CHAR(delivered_at, '${dateFormat}') as period,
        COALESCE(SUM(delivery_fee), 0) as revenue,
        COUNT(*) as orders
       FROM orders
       WHERE status = 'delivered' AND delivered_at >= NOW() - INTERVAL '12 months'
       GROUP BY TO_CHAR(delivered_at, '${dateFormat}')
       ORDER BY period ASC`
        );

        // Total revenue
        const totals = await query(
            `SELECT 
        COALESCE(SUM(delivery_fee), 0) as total_revenue,
        COUNT(*) as total_orders,
        ROUND(AVG(delivery_fee), 2) as avg_fee
       FROM orders
       WHERE status = 'delivered'`
        );

        res.json({
            success: true,
            data: {
                by_supervisor: bySupervisor.rows,
                by_period: byPeriod.rows,
                totals: totals.rows[0],
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get top customers
 * GET /api/analytics/customers
 */
const getCustomerStats = async (req, res, next) => {
    try {
        const { limit = 20 } = req.query;
        const supervisorFilter = req.user.role === 'supervisor' ? 'AND supervisor_id = $2' : '';
        const params = [limit];
        if (req.user.role === 'supervisor') {
            params.push(req.user.id);
        }

        const customers = await query(
            `SELECT 
        customer_phone,
        customer_name,
        COUNT(*) as total_orders,
        COUNT(*) FILTER (WHERE status = 'delivered') as delivered,
        COALESCE(SUM(total) FILTER (WHERE status = 'delivered'), 0) as total_spent,
        MAX(created_at) as last_order
       FROM orders
       WHERE 1=1 ${supervisorFilter}
       GROUP BY customer_phone, customer_name
       ORDER BY total_orders DESC
       LIMIT $1`,
            params
        );

        res.json({
            success: true,
            data: customers.rows,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDashboard,
    getOrderStats,
    getCourierStats,
    getRevenueStats,
    getCustomerStats,
};
