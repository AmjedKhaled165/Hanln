const bcrypt = require('bcryptjs');
const { query } = require('../config/database');

/**
 * Get all users
 * GET /api/users?role=courier
 */
const getUsers = async (req, res, next) => {
    try {
        const { role, supervisor_id, active_only } = req.query;

        let queryText = `
      SELECT u.id, u.uuid, u.username, u.name_ar, u.phone, u.role, 
             u.supervisor_id, u.is_active, u.is_available, u.created_at, u.avatar,
             s.name_ar as supervisor_name
      FROM users u
      LEFT JOIN users s ON u.supervisor_id = s.id
      WHERE 1=1
    `;
        const queryParams = [];
        let paramCount = 0;

        // Role filter
        if (role) {
            paramCount++;
            queryText += ` AND u.role = $${paramCount}`;
            queryParams.push(role);
        }

        // Supervisor filter (for supervisors to see only their couriers)
        if (supervisor_id) {
            paramCount++;
            queryText += ` AND u.supervisor_id = $${paramCount}`;
            queryParams.push(supervisor_id);
        } else if (req.user.role === 'supervisor') {
            // Supervisor can only see their own couriers
            paramCount++;
            queryText += ` AND (u.supervisor_id = $${paramCount} OR u.id = $${paramCount})`;
            queryParams.push(req.user.id);
        }
        // Owner sees all users - no filter needed

        // Active only filter
        if (active_only === 'true') {
            queryText += ' AND u.is_active = true';
        }

        queryText += ' ORDER BY u.created_at DESC';

        const result = await query(queryText, queryParams);

        res.json({
            success: true,
            data: result.rows,
            count: result.rowCount,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get single user by ID
 * GET /api/users/:id
 */
const getUserById = async (req, res, next) => {
    try {
        const { id } = req.params;

        const result = await query(
            `SELECT u.id, u.uuid, u.username, u.name_ar, u.phone, u.role,
              u.supervisor_id, u.is_active, u.is_available, u.created_at, u.avatar,
              s.name_ar as supervisor_name
       FROM users u
       LEFT JOIN users s ON u.supervisor_id = s.id
       WHERE u.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'المستخدم غير موجود', // User not found
            });
        }

        res.json({
            success: true,
            data: result.rows[0],
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create new user
 * POST /api/users
 */
const createUser = async (req, res, next) => {
    try {
        const { username, password, name_ar, phone, role, supervisor_id } = req.body;

        // Supervisors can only create couriers
        if (req.user.role === 'supervisor' && role !== 'courier') {
            return res.status(403).json({
                success: false,
                message: 'المشرف يمكنه إضافة مناديب فقط', // Supervisor can only add couriers
            });
        }

        // Check if username exists
        const existingUser = await query(
            'SELECT id FROM users WHERE username = $1',
            [username]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'اسم المستخدم موجود بالفعل', // Username exists
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);

        // Determine supervisor_id: if supervisor is creating, auto-assign to themselves
        let finalSupervisorId = supervisor_id || null;
        if (req.user.role === 'supervisor' && role === 'courier') {
            finalSupervisorId = req.user.id;
        }

        // Insert user
        const result = await query(
            `INSERT INTO users (username, password_hash, name_ar, phone, role, supervisor_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, uuid, username, name_ar, phone, role, supervisor_id, is_active, is_available, created_at`,
            [username, password_hash, name_ar, phone, role, finalSupervisorId]
        );

        res.status(201).json({
            success: true,
            message: 'تم إنشاء المستخدم بنجاح', // User created
            data: result.rows[0],
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update user
 * PUT /api/users/:id
 */
const updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { username, name_ar, phone, role, supervisor_id, is_active, password } = req.body;
        const requestingUser = req.user;

        console.log(`[updateUser] Updating user ${id}. Avatar present: ${!!req.body.avatar}, Length: ${req.body.avatar?.length}`);

        // Permission Check:
        // 1. Owner can update anyone.
        // 2. User can update themselves.
        if (requestingUser.role !== 'owner' && requestingUser.id !== parseInt(id)) {
            return res.status(403).json({
                success: false,
                message: 'غير مصرح لك بتعديل هذا الملف الشخصي', // Unauthorized
            });
        }

        // Field Restrictions for Non-Owners:
        if (requestingUser.role !== 'owner') {
            // Non-owners cannot change role, is_active, or supervisor_id
            if (role || is_active !== undefined || supervisor_id) {
                return res.status(403).json({
                    success: false,
                    message: 'غير مصرح لك بتعديل الصلاحيات', // Cannot change permissions
                });
            }
        }

        // Check if user exists
        const existingUser = await query('SELECT id, role, username FROM users WHERE id = $1', [id]);

        if (existingUser.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'المستخدم غير موجود', // User not found
            });
        }

        // Prevent changing owner role or deactivating owner
        // Only check if role or is_active is explicitly provided
        if (existingUser.rows[0].role === 'owner') {
            if ((role !== undefined && role !== 'owner') || is_active === false) {
                return res.status(403).json({
                    success: false,
                    message: 'لا يمكن تعديل صلاحيات المالك', // Cannot modify owner
                });
            }
        }

        // Check if new username is already taken (if changing username)
        if (username && username !== existingUser.rows[0].username) {
            const usernameCheck = await query('SELECT id FROM users WHERE username = $1 AND id != $2', [username, id]);
            if (usernameCheck.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'اسم المستخدم موجود بالفعل', // Username already exists
                });
            }
        }

        // Check if new email is already taken (if changing email)
        if (req.body.email && req.body.email !== existingUser.rows[0].email) {
            // Only check if email is not empty
            if (req.body.email.trim() !== '') {
                const emailCheck = await query('SELECT id FROM users WHERE email = $1 AND id != $2', [req.body.email, id]);
                if (emailCheck.rows.length > 0) {
                    return res.status(409).json({
                        success: false,
                        message: 'البريد الإلكتروني موجود بالفعل', // Email already exists
                    });
                }
            }
        }

        let updateQuery = `
      UPDATE users SET
        username = COALESCE($1, username),
        name_ar = COALESCE($2, name_ar),
        phone = COALESCE($3, phone),
        supervisor_id = $4,
        is_active = COALESCE($5, is_active),
        email = COALESCE($6, email),
        avatar = COALESCE($7, avatar)
    `;
        const queryParams = [username, name_ar, phone, supervisor_id || null, is_active, req.body.email, req.body.avatar];

        // Handle password change
        if (password) {
            const salt = await bcrypt.genSalt(10);
            const password_hash = await bcrypt.hash(password, salt);
            updateQuery += `, password_hash = $8`;
            queryParams.push(password_hash);
        }

        queryParams.push(id);
        updateQuery += ` WHERE id = $${queryParams.length} RETURNING id, uuid, username, name_ar, phone, role, email, avatar, supervisor_id, is_active, is_available`;

        const result = await query(updateQuery, queryParams);

        res.json({
            success: true,
            message: 'تم تحديث المستخدم بنجاح', // User updated
            data: result.rows[0],
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Deactivate user (soft delete)
 * DELETE /api/users/:id
 */
const deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;

        // Check if user exists and is not owner
        const existingUser = await query('SELECT id, role FROM users WHERE id = $1', [id]);

        if (existingUser.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'المستخدم غير موجود', // User not found
            });
        }

        if (existingUser.rows[0].role === 'owner') {
            return res.status(403).json({
                success: false,
                message: 'لا يمكن حذف حساب المالك', // Cannot delete owner
            });
        }

        // Hard Delete with Cleanup
        // 1. Update order history (changed_by -> NULL)
        await query('UPDATE order_history SET changed_by = NULL WHERE changed_by = $1', [id]);

        // 2. Update orders (courier_id -> NULL, supervisor_id -> NULL)
        await query('UPDATE orders SET courier_id = NULL WHERE courier_id = $1', [id]);
        await query('UPDATE orders SET supervisor_id = NULL WHERE supervisor_id = $1', [id]);

        // 3. Update users (supervisor_id -> NULL)
        await query('UPDATE users SET supervisor_id = NULL WHERE supervisor_id = $1', [id]);

        // 4. Delete courier locations
        // Use try-catch or ensure table exists. Assuming table exists based on previous flow.
        try {
            await query('DELETE FROM courier_locations WHERE courier_id = $1', [id]);
        } catch (e) {
            console.log('Courier locations table might not exist or empty', e.message);
        }

        // 5. Delete User
        await query('DELETE FROM users WHERE id = $1', [id]);

        res.json({
            success: true,
            message: 'تم حذف المستخدم نهائياً', // User deleted permanently
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Toggle courier availability
 * PATCH /api/users/:id/availability
 */
const toggleAvailability = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { is_available } = req.body;

        // Check permissions: courier can only change their own, supervisor/owner can change anyone
        if (req.user.role === 'courier' && req.user.id !== parseInt(id)) {
            return res.status(403).json({
                success: false,
                message: 'لا يمكنك تغيير حالة مستخدم آخر', // Cannot change other user
            });
        }

        const result = await query(
            `UPDATE users SET is_available = $1 WHERE id = $2 AND role = 'courier'
       RETURNING id, name_ar, is_available`,
            [is_available, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'السائق غير موجود', // Courier not found
            });
        }

        res.json({
            success: true,
            message: is_available ? 'أنت الآن متاح للتوصيل' : 'أنت الآن غير متاح', // Availability message
            data: result.rows[0],
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get available couriers for assignment
 * GET /api/users/couriers/available
 */
const getAvailableCouriers = async (req, res, next) => {
    try {
        let queryText = `
      SELECT id, uuid, username, name_ar, avatar, phone, is_available,
             (SELECT COUNT(*) FROM orders WHERE courier_id = users.id AND status IN ('assigned', 'picked_up', 'out_for_delivery')) as active_orders
      FROM users
      WHERE role = 'courier' AND is_active = true AND is_available = true
    `;
        const queryParams = [];

        // Supervisor sees only their couriers
        if (req.user.role === 'supervisor') {
            queryText += ' AND supervisor_id = $1';
            queryParams.push(req.user.id);
        }

        queryText += ' ORDER BY active_orders ASC, name_ar ASC';

        const result = await query(queryText, queryParams);

        res.json({
            success: true,
            data: result.rows,
            count: result.rowCount,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    toggleAvailability,
    getAvailableCouriers,
};
