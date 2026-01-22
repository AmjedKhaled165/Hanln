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
             u.supervisor_id, u.is_active, u.is_available, u.created_at,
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
              u.supervisor_id, u.is_active, u.is_available, u.created_at,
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
        const { name_ar, phone, role, supervisor_id, is_active, password } = req.body;

        // Check if user exists
        const existingUser = await query('SELECT id, role FROM users WHERE id = $1', [id]);

        if (existingUser.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'المستخدم غير موجود', // User not found
            });
        }

        // Prevent changing owner role or deactivating owner
        if (existingUser.rows[0].role === 'owner' && (role !== 'owner' || is_active === false)) {
            return res.status(403).json({
                success: false,
                message: 'لا يمكن تعديل صلاحيات المالك', // Cannot modify owner
            });
        }

        let updateQuery = `
      UPDATE users SET
        name_ar = COALESCE($1, name_ar),
        phone = COALESCE($2, phone),
        supervisor_id = $3,
        is_active = COALESCE($4, is_active)
    `;
        const queryParams = [name_ar, phone, supervisor_id || null, is_active];

        // Handle password change
        if (password) {
            const salt = await bcrypt.genSalt(10);
            const password_hash = await bcrypt.hash(password, salt);
            updateQuery += `, password_hash = $5`;
            queryParams.push(password_hash);
        }

        queryParams.push(id);
        updateQuery += ` WHERE id = $${queryParams.length} RETURNING id, uuid, username, name_ar, phone, role, supervisor_id, is_active, is_available`;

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

        await query('UPDATE users SET is_active = false WHERE id = $1', [id]);

        res.json({
            success: true,
            message: 'تم إلغاء تفعيل المستخدم بنجاح', // User deactivated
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
      SELECT id, uuid, name_ar, phone, is_available,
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
