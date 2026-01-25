const { v4: uuidv4 } = require('uuid');
const { query, getClient } = require('../config/database');
const config = require('../config');
const invoiceService = require('../services/invoice.service');
const whatsappService = require('../services/whatsapp.service');
const path = require('path');
const fs = require('fs');

/**
 * Generate order number
 */
const generateOrderNumber = () => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `ORD-${dateStr}-${random}`;
};

/**
 * Get orders
 * GET /api/orders
 */
const getOrders = async (req, res, next) => {
    try {
        const { status, start_date, end_date, courier_id, page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;

        let queryText = `
      SELECT o.*, 
             s.name_ar as supervisor_name,
             c.name_ar as courier_name,
             c.phone as courier_phone
      FROM orders o
      LEFT JOIN users s ON o.supervisor_id = s.id
      LEFT JOIN users c ON o.courier_id = c.id
      WHERE 1=1
    `;
        const queryParams = [];
        let paramCount = 0;

        // Role-based filtering - supervisors can see all orders (like owner)
        // Only couriers are restricted to their own orders
        if (req.user.role === 'courier') {
            paramCount++;
            queryText += ` AND o.courier_id = $${paramCount}`;
            queryParams.push(req.user.id);
        }

        // Status filter
        if (status) {
            paramCount++;
            queryText += ` AND o.status = $${paramCount}`;
            queryParams.push(status);
        }

        // Date range filter
        if (start_date) {
            paramCount++;
            queryText += ` AND o.created_at >= $${paramCount}`;
            queryParams.push(start_date);
        }
        if (end_date) {
            paramCount++;
            queryText += ` AND o.created_at <= $${paramCount}`;
            queryParams.push(end_date);
        }

        // Courier filter (for supervisor/owner)
        if (courier_id && req.user.role !== 'courier') {
            paramCount++;
            queryText += ` AND o.courier_id = $${paramCount}`;
            queryParams.push(courier_id);
        }

        // Get total count - simplified query
        let countQuery = `SELECT COUNT(*) as total FROM orders o WHERE 1=1`;
        if (req.user.role === 'courier') {
            countQuery += ` AND o.courier_id = $1`;
        }
        const countParams = req.user.role === 'courier' ? [req.user.id] : [];
        const countResult = await query(countQuery, countParams);

        // Add pagination
        queryText += ` ORDER BY o.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
        queryParams.push(limit, offset);

        const result = await query(queryText, queryParams);

        // Get items for each order
        const orders = await Promise.all(result.rows.map(async (order) => {
            const itemsResult = await query(
                'SELECT * FROM order_items WHERE order_id = $1',
                [order.id]
            );
            return { ...order, items: itemsResult.rows };
        }));

        res.json({
            success: true,
            data: orders,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: parseInt(countResult?.rows[0]?.total || result.rowCount),
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get single order by ID
 * GET /api/orders/:id
 */
const getOrderById = async (req, res, next) => {
    try {
        const { id } = req.params;

        let queryText = `
      SELECT o.*, 
             s.name_ar as supervisor_name, s.phone as supervisor_phone,
             c.name_ar as courier_name, c.phone as courier_phone
      FROM orders o
      LEFT JOIN users s ON o.supervisor_id = s.id
      LEFT JOIN users c ON o.courier_id = c.id
      WHERE o.id = $1
    `;
        const queryParams = [id];

        // Role-based access check
        if (req.user.role === 'supervisor') {
            queryText += ' AND o.supervisor_id = $2';
            queryParams.push(req.user.id);
        } else if (req.user.role === 'courier') {
            queryText += ' AND o.courier_id = $2';
            queryParams.push(req.user.id);
        }

        const result = await query(queryText, queryParams);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود', // Order not found
            });
        }

        // Get order items
        const itemsResult = await query(
            'SELECT * FROM order_items WHERE order_id = $1',
            [id]
        );

        // Get order history
        const historyResult = await query(
            `SELECT oh.*, u.name_ar as changed_by_name
       FROM order_history oh
       LEFT JOIN users u ON oh.changed_by = u.id
       WHERE oh.order_id = $1
       ORDER BY oh.created_at DESC`,
            [id]
        );

        res.json({
            success: true,
            data: {
                ...result.rows[0],
                items: itemsResult.rows,
                history: historyResult.rows,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create new order
 * POST /api/orders
 */
const createOrder = async (req, res, next) => {
    const client = await getClient();

    try {
        await client.query('BEGIN');

        const {
            customer_name,
            customer_phone,
            delivery_address,
            delivery_lat,
            delivery_lng,
            delivery_fee,
            notes,
            items,
            courier_id, // Optional: assign courier immediately
        } = req.body;

        const order_number = generateOrderNumber();
        const tracking_token = uuidv4();

        // Calculate subtotal from items (prices may be null if courier will set them)
        const subtotal = items.reduce((sum, item) => {
            const itemTotal = (item.unit_price || item.price || 0) * (item.quantity || 1);
            return sum + itemTotal;
        }, 0);
        const total = subtotal + parseFloat(delivery_fee || 0);

        // Insert order
        const orderResult = await client.query(
            `INSERT INTO orders (
        order_number, customer_name, customer_phone, delivery_address,
        delivery_lat, delivery_lng, delivery_fee, subtotal, total,
        notes, supervisor_id, courier_id, tracking_token
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *`,
            [
                order_number, customer_name, customer_phone, delivery_address,
                delivery_lat || null, delivery_lng || null, delivery_fee || 0, subtotal, total,
                notes || null, req.user.id, courier_id || null, tracking_token
            ]
        );

        const order = orderResult.rows[0];

        // Insert order items
        const insertedItems = [];
        for (const item of items) {
            const itemName = item.name_ar || item.name;
            const itemPrice = item.unit_price || item.price || 0;
            const itemTotal = itemPrice * (item.quantity || 1);
            const itemResult = await client.query(
                `INSERT INTO order_items (order_id, name_ar, quantity, unit_price, total_price, notes)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
                [order.id, itemName, item.quantity || 1, itemPrice, itemTotal, item.notes || item.note || null]
            );
            insertedItems.push(itemResult.rows[0]);
        }

        // Add history entry
        await client.query(
            `INSERT INTO order_history (order_id, action, new_status, changed_by, notes)
       VALUES ($1, $2, $3, $4, $5)`,
            [order.id, 'created', 'pending', req.user.id, 'تم إنشاء الطلب']
        );

        await client.query('COMMIT');

        // Emit real-time event
        const io = req.app.get('io');
        if (io) {
            io.emit('new-order', { order: { ...order, items: insertedItems } });
        }

        res.status(201).json({
            success: true,
            message: 'تم إنشاء الطلب بنجاح', // Order created
            data: {
                ...order,
                items: insertedItems,
                tracking_url: `${config.trackingBaseUrl}/${tracking_token}`,
            },
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

/**
 * Update order
 * PUT /api/orders/:id
 */
const updateOrder = async (req, res, next) => {
    const client = await getClient();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const {
            customer_name,
            customer_phone,
            delivery_address,
            delivery_lat,
            delivery_lng,
            delivery_fee,
            notes,
            status,
            courier_id,
            items, // Array of items with { id, name_ar, quantity, unit_price } or new items without id
        } = req.body;

        // Check if order exists and user has permission
        const existingOrder = await client.query(
            'SELECT * FROM orders WHERE id = $1',
            [id]
        );

        if (existingOrder.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود', // Order not found
            });
        }

        // Only owner and supervisor can update orders
        if (req.user.role === 'courier') {
            await client.query('ROLLBACK');
            return res.status(403).json({
                success: false,
                message: 'غير مصرح لك بتعديل الطلبات',
            });
        }

        const oldOrder = existingOrder.rows[0];
        const oldCourierId = oldOrder.courier_id;

        // Handle items update if provided
        let subtotal = oldOrder.subtotal;
        if (items && Array.isArray(items)) {
            // Get current items
            const currentItems = await client.query(
                'SELECT id FROM order_items WHERE order_id = $1',
                [id]
            );
            const currentItemIds = currentItems.rows.map(i => i.id);
            const newItemIds = items.filter(i => i.id).map(i => i.id);

            // Delete removed items
            const itemsToDelete = currentItemIds.filter(cid => !newItemIds.includes(cid));
            if (itemsToDelete.length > 0) {
                await client.query(
                    'DELETE FROM order_items WHERE id = ANY($1) AND order_id = $2',
                    [itemsToDelete, id]
                );
            }

            // Update or insert items
            for (const item of items) {
                const itemPrice = item.unit_price || item.price || 0;
                const itemTotal = itemPrice * (item.quantity || 1);

                if (item.id) {
                    // Update existing item
                    await client.query(
                        `UPDATE order_items SET 
                            name_ar = COALESCE($1, name_ar),
                            quantity = COALESCE($2, quantity),
                            unit_price = COALESCE($3, unit_price),
                            total_price = $4,
                            notes = $5
                         WHERE id = $6 AND order_id = $7`,
                        [item.name_ar, item.quantity, itemPrice, itemTotal, item.notes || null, item.id, id]
                    );
                } else {
                    // Insert new item
                    await client.query(
                        `INSERT INTO order_items (order_id, name_ar, quantity, unit_price, total_price, notes)
                         VALUES ($1, $2, $3, $4, $5, $6)`,
                        [id, item.name_ar || item.name, item.quantity || 1, itemPrice, itemTotal, item.notes || null]
                    );
                }
            }

            // Recalculate subtotal
            const itemsTotal = await client.query(
                'SELECT SUM(total_price) as subtotal FROM order_items WHERE order_id = $1',
                [id]
            );
            subtotal = parseFloat(itemsTotal.rows[0].subtotal) || 0;
        }

        // Determine effective status
        let effectiveStatus = status;

        // If courier changed but status wasn't explicitly set, reset to 'assigned'
        // This ensures the new driver starts fresh and 'delivered' stats aren't carried over if reassigned
        if (courier_id !== undefined && courier_id !== oldCourierId && !status) {
            effectiveStatus = 'assigned';
        } else if (!effectiveStatus) {
            effectiveStatus = oldOrder.status;
        }

        // Calculate new total
        const newDeliveryFee = delivery_fee !== undefined ? parseFloat(delivery_fee) : parseFloat(oldOrder.delivery_fee);
        const newTotal = subtotal + newDeliveryFee;

        // Build update query
        const result = await client.query(
            `UPDATE orders SET
                customer_name = COALESCE($1, customer_name),
                customer_phone = COALESCE($2, customer_phone),
                delivery_address = COALESCE($3, delivery_address),
                delivery_lat = COALESCE($4, delivery_lat),
                delivery_lng = COALESCE($5, delivery_lng),
                delivery_fee = $6,
                subtotal = $7,
                total = $8,
                notes = COALESCE($9, notes),
                status = COALESCE($10, status),
                courier_id = $11
            WHERE id = $12
            RETURNING *`,
            [
                customer_name, customer_phone, delivery_address,
                delivery_lat, delivery_lng, newDeliveryFee,
                subtotal, newTotal, notes, effectiveStatus,
                courier_id !== undefined ? courier_id : oldOrder.courier_id,
                id
            ]
        );

        // Add history entry
        let historyNotes = 'تم تعديل بيانات الطلب';
        if (courier_id && courier_id !== oldCourierId) {
            historyNotes = 'تم نقل الطلب لمندوب آخر';
        }
        if (status && status !== oldOrder.status) {
            historyNotes = `تم تغيير الحالة من ${oldOrder.status} إلى ${status}`;
        }

        await client.query(
            `INSERT INTO order_history (order_id, action, old_status, new_status, changed_by, notes)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [id, 'updated', oldOrder.status, status || oldOrder.status, req.user.id, historyNotes]
        );

        await client.query('COMMIT');

        // Get updated items
        const updatedItems = await query(
            'SELECT * FROM order_items WHERE order_id = $1',
            [id]
        );

        // Notify couriers if courier changed
        const io = req.app.get('io');
        if (io) {
            if (courier_id && courier_id !== oldCourierId) {
                // Notify old courier
                if (oldCourierId) {
                    io.emit(`courier-${oldCourierId}`, { action: 'order_removed', orderId: id });
                }
                // Notify new courier
                io.emit(`courier-${courier_id}`, { action: 'new_assignment', order: result.rows[0] });
            }
            io.emit(`order-${id}`, { action: 'updated', order: result.rows[0] });
        }

        res.json({
            success: true,
            message: 'تم تحديث الطلب بنجاح', // Order updated
            data: {
                ...result.rows[0],
                items: updatedItems.rows,
            },
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    }
};

/**
 * Delete order permanently
 * DELETE /api/orders/:id/permanent
 */
const deleteOrderPermanently = async (req, res, next) => {
    const client = await getClient();

    try {
        await client.query('BEGIN');

        const { id } = req.params;

        // Only owner can permanently delete
        if (req.user.role !== 'owner') {
            await client.query('ROLLBACK');
            return res.status(403).json({
                success: false,
                message: 'فقط المالك يمكنه حذف الطلبات نهائياً',
            });
        }

        // Check order exists
        const existingOrder = await client.query(
            'SELECT * FROM orders WHERE id = $1',
            [id]
        );

        if (existingOrder.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود',
            });
        }

        // Delete order items first
        await client.query('DELETE FROM order_items WHERE order_id = $1', [id]);

        // Delete order history
        await client.query('DELETE FROM order_history WHERE order_id = $1', [id]);

        // Delete order
        await client.query('DELETE FROM orders WHERE id = $1', [id]);

        await client.query('COMMIT');

        // Notify if order was assigned
        const io = req.app.get('io');
        if (io && existingOrder.rows[0].courier_id) {
            io.emit(`courier-${existingOrder.rows[0].courier_id}`, { action: 'order_deleted', orderId: id });
        }

        res.json({
            success: true,
            message: 'تم حذف الطلب نهائياً',
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    }
};

/**
 * Update order status
 * PATCH /api/orders/:id/status
 */
const updateOrderStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        // Get current order
        const existingOrder = await query('SELECT * FROM orders WHERE id = $1', [id]);

        if (existingOrder.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود', // Order not found
            });
        }

        const order = existingOrder.rows[0];
        const oldStatus = order.status;

        // Validate status transition and permissions
        const validTransitions = {
            pending: ['assigned', 'picked_up', 'cancelled'],
            assigned: ['picked_up', 'cancelled'],
            picked_up: ['out_for_delivery', 'cancelled'],
            out_for_delivery: ['delivered', 'cancelled'],
            delivered: [],
            cancelled: [],
        };

        if (!validTransitions[oldStatus].includes(status)) {
            return res.status(400).json({
                success: false,
                message: `لا يمكن تغيير الحالة من ${oldStatus} إلى ${status}`, // Invalid transition
            });
        }

        // Role-based restrictions
        if (req.user.role === 'courier') {
            // Case 1: Picking up a pending order (not yet assigned)
            if (oldStatus === 'pending' && status === 'picked_up') {
                // This is allowed - courier is claiming the order
                console.log(`CLAIM: Courier ${req.user.id} claiming pending order ${id}`);
            }
            // Case 2: Already assigned to the courier
            else if (order.courier_id === req.user.id) {
                // Courier can only change to: out_for_delivery, delivered, cancelled
                if (!['picked_up', 'out_for_delivery', 'delivered', 'cancelled'].includes(status)) {
                    return res.status(403).json({
                        success: false,
                        message: 'لا يمكنك تغيير الحالة إلى هذه القيمة', // Cannot set this status
                    });
                }
            }
            // Case 3: Not assigned to this courier and not pending
            else {
                return res.status(403).json({
                    success: false,
                    message: 'هذا الطلب غير مسند إليك', // Order not assigned to you
                });
            }
        }

        // Build update query with timestamp and potentially courier assignment
        let timestampField = '';
        let courierAssignmentField = '';
        const queryParams = [status, id];

        if (status === 'picked_up') {
            timestampField = ', picked_up_at = NOW()';
            // If it was pending, assign it to the courier now
            if (oldStatus === 'pending' && req.user.role === 'courier') {
                courierAssignmentField = ', courier_id = $3, assigned_at = NOW()';
                queryParams.push(req.user.id);
            }
        }
        if (status === 'delivered') timestampField = ', delivered_at = NOW()';
        if (status === 'cancelled') timestampField = ', cancelled_at = NOW()';

        const result = await query(
            `UPDATE orders SET status = $1 ${timestampField} ${courierAssignmentField} WHERE id = $2 RETURNING *`,
            queryParams
        );

        // Add history entry
        const statusMessages = {
            assigned: 'تم تعيين السائق',
            picked_up: 'تم استلام الطلب',
            out_for_delivery: 'الطلب في الطريق',
            delivered: 'تم التوصيل',
            cancelled: 'تم إلغاء الطلب',
        };

        await query(
            `INSERT INTO order_history (order_id, action, old_status, new_status, changed_by, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
            [id, 'status_change', oldStatus, status, req.user.id, statusMessages[status]]
        );

        // Emit real-time event
        const io = req.app.get('io');
        if (io) {
            io.emit(`order-${id}`, { action: 'status_changed', status, message: statusMessages[status] });
            io.to(`track-${order.tracking_token}`).emit('status-update', { status, message: statusMessages[status] });

            // Emit specific events for manager/owner notifications
            if (status === 'picked_up') {
                console.log('📦 Emitting order-picked-up event for order:', id);
                io.emit('order-picked-up', {
                    orderId: parseInt(id),
                    courierId: req.user.id,
                    message: statusMessages[status]
                });
            }

            // Send WhatsApp Invoice on Delivery
            if (status === 'delivered') {
                // Fetch full order details including items for invoice
                const fullOrderResult = await query(
                    `SELECT o.*, 
                            c.name_ar as courier_name, c.phone as courier_phone
                     FROM orders o
                     LEFT JOIN users c ON o.courier_id = c.id
                     WHERE o.id = $1`,
                    [id]
                );

                if (fullOrderResult.rows.length > 0) {
                    const fullOrder = fullOrderResult.rows[0];
                    const itemsResult = await query('SELECT * FROM order_items WHERE order_id = $1', [id]);
                    fullOrder.items = itemsResult.rows;

                    // Send Invoice asynchronously
                    whatsappService.sendInvoice(fullOrder);
                }
            }
        }

        res.json({
            success: true,
            message: statusMessages[status],
            data: result.rows[0],
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Assign courier to order
 * POST /api/orders/:id/assign
 */
const assignCourier = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { courier_id } = req.body;

        // Check order exists
        const existingOrder = await query(
            'SELECT * FROM orders WHERE id = $1' + (req.user.role === 'supervisor' ? ' AND supervisor_id = $2' : ''),
            req.user.role === 'supervisor' ? [id, req.user.id] : [id]
        );

        if (existingOrder.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود', // Order not found
            });
        }

        if (existingOrder.rows[0].status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: 'لا يمكن تعيين سائق لطلب غير قيد الانتظار', // Can only assign to pending orders
            });
        }

        // Check courier exists and is available
        const courier = await query(
            "SELECT id, name_ar, is_active, is_available FROM users WHERE id = $1 AND role = 'courier'",
            [courier_id]
        );

        if (courier.rows.length === 0 || !courier.rows[0].is_active) {
            return res.status(404).json({
                success: false,
                message: 'السائق غير موجود أو غير نشط', // Courier not found or inactive
            });
        }

        // Update order
        const result = await query(
            `UPDATE orders SET courier_id = $1, status = 'assigned', assigned_at = NOW()
       WHERE id = $2 RETURNING *`,
            [courier_id, id]
        );

        // Add history
        await query(
            `INSERT INTO order_history (order_id, action, old_status, new_status, changed_by, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
            [id, 'assigned', 'pending', 'assigned', req.user.id, `تم تعيين ${courier.rows[0].name_ar}`]
        );

        // Emit events
        const io = req.app.get('io');
        if (io) {
            io.emit(`courier-${courier_id}`, { action: 'new_assignment', order: result.rows[0] });
        }

        res.json({
            success: true,
            message: `تم تعيين الطلب إلى ${courier.rows[0].name_ar}`, // Assigned to courier
            data: result.rows[0],
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Cancel order
 * DELETE /api/orders/:id
 */
const cancelOrder = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const existingOrder = await query(
            'SELECT * FROM orders WHERE id = $1' + (req.user.role === 'supervisor' ? ' AND supervisor_id = $2' : ''),
            req.user.role === 'supervisor' ? [id, req.user.id] : [id]
        );

        if (existingOrder.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود', // Order not found
            });
        }

        if (['delivered', 'cancelled'].includes(existingOrder.rows[0].status)) {
            return res.status(400).json({
                success: false,
                message: 'لا يمكن إلغاء هذا الطلب', // Cannot cancel this order
            });
        }

        const oldStatus = existingOrder.rows[0].status;

        const result = await query(
            "UPDATE orders SET status = 'cancelled', cancelled_at = NOW() WHERE id = $1 RETURNING *",
            [id]
        );

        await query(
            `INSERT INTO order_history (order_id, action, old_status, new_status, changed_by, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
            [id, 'cancelled', oldStatus, 'cancelled', req.user.id, reason || 'تم إلغاء الطلب']
        );

        // Notify courier if assigned
        const io = req.app.get('io');
        if (io && existingOrder.rows[0].courier_id) {
            io.emit(`courier-${existingOrder.rows[0].courier_id}`, { action: 'order_cancelled', orderId: id });
        }

        res.json({
            success: true,
            message: 'تم إلغاء الطلب بنجاح', // Order cancelled
            data: result.rows[0],
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update order item (courier)
 * PATCH /api/orders/:orderId/items/:itemId
 */
const updateOrderItem = async (req, res, next) => {
    try {
        const { orderId, itemId } = req.params;
        const { quantity, unit_price } = req.body;

        // Verify courier is assigned to this order
        if (req.user.role === 'courier') {
            const order = await query(
                'SELECT * FROM orders WHERE id = $1 AND courier_id = $2',
                [orderId, req.user.id]
            );
            if (order.rows.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'هذا الطلب غير مسند إليك', // Order not assigned to you
                });
            }
        }

        // Update item
        const newTotalPrice = (quantity || 0) * (unit_price || 0);

        const result = await query(
            `UPDATE order_items SET
        quantity = COALESCE($1, quantity),
        unit_price = COALESCE($2, unit_price),
        total_price = $3
      WHERE id = $4 AND order_id = $5
      RETURNING *`,
            [quantity, unit_price, newTotalPrice, itemId, orderId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'المنتج غير موجود', // Item not found
            });
        }

        // Recalculate order totals
        const itemsResult = await query(
            'SELECT SUM(total_price) as subtotal FROM order_items WHERE order_id = $1',
            [orderId]
        );
        const subtotal = itemsResult.rows[0].subtotal || 0;

        const orderResult = await query(
            'UPDATE orders SET subtotal = $1, total = subtotal + delivery_fee WHERE id = $2 RETURNING *',
            [subtotal, orderId]
        );

        res.json({
            success: true,
            message: 'تم تحديث المنتج', // Item updated
            data: {
                item: result.rows[0],
                order: orderResult.rows[0],
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Generate invoice
 * POST /api/orders/:id/invoice
 */
const generateInvoice = async (req, res, next) => {
    try {
        const { id } = req.params;

        // Get order with items
        const orderResult = await query(
            `SELECT o.*, c.name_ar as courier_name, c.phone as courier_phone
       FROM orders o
       LEFT JOIN users c ON o.courier_id = c.id
       WHERE o.id = $1`,
            [id]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود', // Order not found
            });
        }

        const order = orderResult.rows[0];

        // Get items
        const itemsResult = await query(
            'SELECT * FROM order_items WHERE order_id = $1',
            [id]
        );

        // Generate PDF
        const invoicePath = await invoiceService.generateInvoice({
            ...order,
            items: itemsResult.rows,
            tracking_url: `${config.trackingBaseUrl}/${order.tracking_token}`,
        });

        // Update order with invoice URL
        const invoiceUrl = `/invoices/${path.basename(invoicePath)}`;
        await query(
            'UPDATE orders SET invoice_url = $1 WHERE id = $2',
            [invoiceUrl, id]
        );

        res.json({
            success: true,
            message: 'تم إنشاء الفاتورة', // Invoice generated
            data: {
                invoice_url: invoiceUrl,
                order_number: order.order_number,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get invoice
 * GET /api/orders/:id/invoice
 */
const getInvoice = async (req, res, next) => {
    try {
        const { id } = req.params;

        const orderResult = await query(
            'SELECT invoice_url, order_number FROM orders WHERE id = $1',
            [id]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود', // Order not found
            });
        }

        const order = orderResult.rows[0];

        if (!order.invoice_url) {
            return res.status(404).json({
                success: false,
                message: 'لم يتم إنشاء فاتورة بعد', // No invoice yet
            });
        }

        res.json({
            success: true,
            data: {
                invoice_url: order.invoice_url,
                order_number: order.order_number,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get orders for current courier
 * GET /api/orders/my-orders
 */
const getCourierOrders = async (req, res, next) => {
    try {
        const result = await query(
            `SELECT o.*, 
                    s.name_ar as supervisor_name
             FROM orders o
             LEFT JOIN users s ON o.supervisor_id = s.id
             WHERE o.courier_id = $1 AND o.status NOT IN ('cancelled', 'delivered')
             ORDER BY o.created_at DESC`,
            [req.user.id]
        );

        // Get items for each order
        const orders = await Promise.all(result.rows.map(async (order) => {
            const itemsResult = await query(
                'SELECT * FROM order_items WHERE order_id = $1',
                [order.id]
            );
            return { ...order, items: itemsResult.rows };
        }));

        res.json({
            success: true,
            data: orders,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update order item prices (batch)
 * PATCH /api/orders/:id/items
 */
const updateOrderItemPrices = async (req, res, next) => {
    const client = await getClient();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const { items } = req.body;
        const orderId = parseInt(id);
        const courierId = parseInt(req.user.id);

        console.log('📝 updateOrderItemPrices - orderId:', orderId, 'courierId:', courierId);
        console.log('📝 Items received:', JSON.stringify(items));

        // Check order belongs to courier
        const orderCheck = await client.query(
            'SELECT * FROM orders WHERE id = $1 AND courier_id = $2',
            [orderId, courierId]
        );

        if (orderCheck.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود أو غير مصرح',
            });
        }

        // Update each item price
        for (const item of items) {
            const itemPrice = parseFloat(item.price) || 0;
            const itemId = parseInt(item.id);

            // First get the quantity for this item
            const itemData = await client.query(
                'SELECT quantity FROM order_items WHERE id = $1 AND order_id = $2',
                [itemId, orderId]
            );

            if (itemData.rows.length > 0) {
                const quantity = parseInt(itemData.rows[0].quantity) || 1;
                const totalPrice = itemPrice * quantity;

                await client.query(
                    `UPDATE order_items 
                     SET unit_price = $1, total_price = $2
                     WHERE id = $3 AND order_id = $4`,
                    [itemPrice, totalPrice, itemId, orderId]
                );
            }
        }

        // Recalculate order totals
        const itemsTotal = await client.query(
            'SELECT SUM(total_price) as subtotal FROM order_items WHERE order_id = $1',
            [orderId]
        );

        const order = orderCheck.rows[0];
        const subtotal = parseFloat(itemsTotal.rows[0].subtotal) || 0;
        const total = subtotal + parseFloat(order.delivery_fee);

        await client.query(
            'UPDATE orders SET subtotal = $1, total = $2 WHERE id = $3',
            [subtotal, total, orderId]
        );

        await client.query('COMMIT');

        // Emit real-time event for price update
        const io = req.app.get('io');
        if (io) {
            io.emit('order-prices-updated', {
                orderId: orderId,
                courierId: req.user.id,
                subtotal,
                total,
                items
            });
            io.emit(`order-${orderId}`, {
                action: 'prices_updated',
                orderId: orderId,
                subtotal,
                total
            });
        }

        res.json({
            success: true,
            message: 'تم تحديث الأسعار بنجاح',
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    }
};

/**
 * Complete order delivery
 * POST /api/orders/:id/complete
 */
const completeOrder = async (req, res, next) => {
    const client = await getClient();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const { total_amount } = req.body;
        const orderId = parseInt(id);
        const courierId = parseInt(req.user.id);
        const totalAmount = parseFloat(total_amount) || 0;

        console.log('🚀 completeOrder - orderId:', orderId, 'courierId:', courierId, 'total:', totalAmount);

        // Check order belongs to courier
        const orderCheck = await client.query(
            'SELECT * FROM orders WHERE id = $1 AND courier_id = $2',
            [orderId, courierId]
        );

        if (orderCheck.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                message: 'الطلب غير موجود أو غير مصرح',
            });
        }

        // Update order status and total
        await client.query(
            `UPDATE orders 
             SET status = 'delivered', 
                 total = $1,
                 delivered_at = NOW()
             WHERE id = $2`,
            [totalAmount, orderId]
        );

        // Add history
        await client.query(
            `INSERT INTO order_history (order_id, action, old_status, new_status, changed_by, notes)
             VALUES ($1, 'status_changed', $2, 'delivered', $3, 'تم تسليم الطلب')`,
            [orderId, orderCheck.rows[0].status, courierId]
        );

        await client.query('COMMIT');

        // Get full order details for socket and invoice
        const updatedOrder = await query(
            `SELECT o.*, c.name_ar as courier_name, c.phone as courier_phone
             FROM orders o 
             LEFT JOIN users c ON o.courier_id = c.id 
             WHERE o.id = $1`,
            [orderId]
        );

        // Get items for invoice
        const itemsResult = await query('SELECT * FROM order_items WHERE order_id = $1', [orderId]);
        const fullOrder = { ...updatedOrder.rows[0], items: itemsResult.rows };

        // Send WhatsApp Invoice
        whatsappService.sendInvoice(fullOrder);

        // Emit real-time event
        const io = req.app.get('io');
        console.log('📣 Emitting order-completed event for order:', orderId);
        if (io) {
            io.emit('order-completed', {
                orderId: orderId,
                courierId: courierId,
                total: totalAmount,
                order: updatedOrder.rows[0]
            });
            io.emit(`order-${orderId}`, {
                action: 'completed',
                orderId: orderId,
                total: totalAmount
            });
            console.log('📣 Event emitted successfully');
        } else {
            console.log('❌ Socket.io not available');
        }

        res.json({
            success: true,
            message: 'تم تسليم الطلب بنجاح',
        });
    } catch (error) {
        console.error('❌ completeOrder error:', error);
        await client.query('ROLLBACK');
        next(error);
    }
};

module.exports = {
    getOrders,
    getOrderById,
    createOrder,
    updateOrder,
    updateOrderStatus,
    assignCourier,
    cancelOrder,
    deleteOrderPermanently,
    updateOrderItem,
    generateInvoice,
    getInvoice,
    getCourierOrders,
    updateOrderItemPrices,
    completeOrder,
};
