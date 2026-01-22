const { query } = require('../config/database');

/**
 * Update courier location
 * POST /api/tracking/location
 */
const updateLocation = async (req, res, next) => {
    try {
        const { latitude, longitude, accuracy, speed, heading, order_id } = req.body;

        if (req.user.role !== 'courier') {
            return res.status(403).json({
                success: false,
                message: 'فقط السائقين يمكنهم تحديث الموقع', // Only couriers can update location
            });
        }

        // Insert location record
        await query(
            `INSERT INTO courier_locations (courier_id, order_id, latitude, longitude, accuracy, speed, heading)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [req.user.id, order_id || null, latitude, longitude, accuracy || null, speed || null, heading || null]
        );

        // If order_id provided, emit to tracking room
        if (order_id) {
            const orderResult = await query(
                'SELECT tracking_token FROM orders WHERE id = $1 AND courier_id = $2',
                [order_id, req.user.id]
            );

            if (orderResult.rows.length > 0) {
                const io = req.app.get('io');
                if (io) {
                    io.to(`track-${orderResult.rows[0].tracking_token}`).emit('location-update', {
                        latitude,
                        longitude,
                        heading,
                        speed,
                        timestamp: new Date().toISOString(),
                    });
                }
            }
        }

        res.json({
            success: true,
            message: 'تم تحديث الموقع', // Location updated
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get order location by tracking token (public)
 * GET /api/tracking/:token
 */
const getOrderLocation = async (req, res, next) => {
    try {
        const { token } = req.params;

        // Get order by tracking token
        const orderResult = await query(
            `SELECT o.id, o.order_number, o.status, o.customer_name, o.delivery_address,
              o.created_at, o.assigned_at, o.picked_up_at, o.delivered_at,
              c.name_ar as courier_name, c.phone as courier_phone
       FROM orders o
       LEFT JOIN users c ON o.courier_id = c.id
       WHERE o.tracking_token = $1`,
            [token]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'رابط التتبع غير صالح', // Invalid tracking link
            });
        }

        const order = orderResult.rows[0];

        // Get latest courier location if order is in transit
        let location = null;
        if (['assigned', 'picked_up', 'out_for_delivery'].includes(order.status)) {
            const locationResult = await query(
                `SELECT latitude, longitude, heading, speed, recorded_at
         FROM courier_locations
         WHERE order_id = $1
         ORDER BY recorded_at DESC
         LIMIT 1`,
                [order.id]
            );

            if (locationResult.rows.length > 0) {
                location = locationResult.rows[0];
            }
        }

        res.json({
            success: true,
            data: {
                order: {
                    order_number: order.order_number,
                    status: order.status,
                    delivery_address: order.delivery_address,
                    courier_name: order.courier_name,
                    courier_phone: order.courier_phone,
                    created_at: order.created_at,
                    assigned_at: order.assigned_at,
                    picked_up_at: order.picked_up_at,
                    delivered_at: order.delivered_at,
                },
                location,
                status_message: getStatusMessage(order.status),
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get tracking history for an order
 * GET /api/tracking/order/:orderId
 */
const getTrackingHistory = async (req, res, next) => {
    try {
        const { orderId } = req.params;

        // Verify access
        let accessQuery = 'SELECT id, courier_id FROM orders WHERE id = $1';
        const accessParams = [orderId];

        if (req.user.role === 'supervisor') {
            accessQuery += ' AND supervisor_id = $2';
            accessParams.push(req.user.id);
        } else if (req.user.role === 'courier') {
            accessQuery += ' AND courier_id = $2';
            accessParams.push(req.user.id);
        }

        const accessResult = await query(accessQuery, accessParams);
        if (accessResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود', // Order not found
            });
        }

        // Get location history
        const locationsResult = await query(
            `SELECT latitude, longitude, heading, speed, recorded_at
       FROM courier_locations
       WHERE order_id = $1
       ORDER BY recorded_at ASC`,
            [orderId]
        );

        res.json({
            success: true,
            data: locationsResult.rows,
            count: locationsResult.rowCount,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get courier's current location
 * GET /api/tracking/courier/:courierId/current
 */
const getCourierLocation = async (req, res, next) => {
    try {
        const { courierId } = req.params;

        // Only owner and supervisor can see courier locations
        if (req.user.role === 'courier') {
            return res.status(403).json({
                success: false,
                message: 'غير مصرح لك بهذا الإجراء', // Not authorized
            });
        }

        // For supervisor, verify it's their courier
        if (req.user.role === 'supervisor') {
            const courierCheck = await query(
                'SELECT id FROM users WHERE id = $1 AND supervisor_id = $2',
                [courierId, req.user.id]
            );
            if (courierCheck.rows.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'هذا السائق ليس ضمن فريقك', // Not your courier
                });
            }
        }

        const locationResult = await query(
            `SELECT cl.latitude, cl.longitude, cl.heading, cl.speed, cl.recorded_at,
              u.name_ar as courier_name, u.phone as courier_phone, u.is_available
       FROM courier_locations cl
       JOIN users u ON cl.courier_id = u.id
       WHERE cl.courier_id = $1
       ORDER BY cl.recorded_at DESC
       LIMIT 1`,
            [courierId]
        );

        if (locationResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'لا يوجد موقع متاح لهذا السائق', // No location available
            });
        }

        res.json({
            success: true,
            data: locationResult.rows[0],
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Helper function to get status message in Arabic
 */
const getStatusMessage = (status) => {
    const messages = {
        pending: 'في انتظار التعيين',
        assigned: 'تم تعيين السائق',
        picked_up: 'تم استلام الطلب',
        out_for_delivery: 'الطلب في الطريق إليك',
        delivered: 'تم التوصيل بنجاح',
        cancelled: 'تم إلغاء الطلب',
    };
    return messages[status] || status;
};

module.exports = {
    updateLocation,
    getOrderLocation,
    getTrackingHistory,
    getCourierLocation,
};
