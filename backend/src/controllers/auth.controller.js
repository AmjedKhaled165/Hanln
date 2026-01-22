const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { query } = require('../config/database');

/**
 * Login user
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
    try {
        const { username, password, role } = req.body;

        // Build query - search by username, phone, or email (full email or part before @)
        let queryText = '';
        let queryParams = [];

        // Check if input looks like an email
        const isEmail = username.includes('@');
        const usernamePart = isEmail ? username.split('@')[0] : null;

        if (role) {
            // With role filter
            if (isEmail) {
                queryText = `SELECT * FROM users WHERE 
                    (LOWER(username) = LOWER($1) OR phone = $1 OR LOWER(username) = LOWER($2)) 
                    AND role = $3 AND is_active = true`;
                queryParams = [username, usernamePart, role];
            } else {
                queryText = `SELECT * FROM users WHERE 
                    (LOWER(username) = LOWER($1) OR phone = $1) 
                    AND role = $2 AND is_active = true`;
                queryParams = [username, role];
            }
        } else {
            // Without role filter
            if (isEmail) {
                queryText = `SELECT * FROM users WHERE 
                    (LOWER(username) = LOWER($1) OR phone = $1 OR LOWER(username) = LOWER($2)) 
                    AND is_active = true`;
                queryParams = [username, usernamePart];
            } else {
                queryText = `SELECT * FROM users WHERE 
                    (LOWER(username) = LOWER($1) OR phone = $1) 
                    AND is_active = true`;
                queryParams = [username];
            }
        }

        const result = await query(queryText, queryParams);

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'اسم المستخدم أو كلمة المرور غير صحيحة', // Invalid credentials
            });
        }

        const user = result.rows[0];

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);

        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'اسم المستخدم أو كلمة المرور غير صحيحة', // Invalid credentials
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                userId: user.id,
                uuid: user.uuid,
                role: user.role,
            },
            config.jwt.secret,
            { expiresIn: config.jwt.expiresIn }
        );

        // Remove sensitive data
        delete user.password_hash;

        res.json({
            success: true,
            message: 'تم تسجيل الدخول بنجاح', // Login successful
            data: {
                user: {
                    id: user.id,
                    uuid: user.uuid,
                    username: user.username,
                    name_ar: user.name_ar,
                    phone: user.phone,
                    role: user.role,
                    is_available: user.is_available,
                },
                token,
                expiresIn: config.jwt.expiresIn,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Refresh token
 * POST /api/auth/refresh
 */
const refreshToken = async (req, res, next) => {
    try {
        const user = req.user;

        // Generate new token
        const token = jwt.sign(
            {
                userId: user.id,
                uuid: user.uuid,
                role: user.role,
            },
            config.jwt.secret,
            { expiresIn: config.jwt.expiresIn }
        );

        res.json({
            success: true,
            message: 'تم تجديد الرمز بنجاح', // Token refreshed
            data: {
                token,
                expiresIn: config.jwt.expiresIn,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get current user
 * GET /api/auth/me
 */
const getCurrentUser = async (req, res, next) => {
    try {
        const result = await query(
            `SELECT u.id, u.uuid, u.username, u.name_ar, u.phone, u.role, u.is_available, u.supervisor_id,
              s.name_ar as supervisor_name
       FROM users u
       LEFT JOIN users s ON u.supervisor_id = s.id
       WHERE u.id = $1`,
            [req.user.id]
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
 * Change password
 * POST /api/auth/change-password
 */
const changePassword = async (req, res, next) => {
    try {
        const { current_password, new_password } = req.body;

        if (!current_password || !new_password) {
            return res.status(400).json({
                success: false,
                message: 'كلمة المرور الحالية والجديدة مطلوبة', // Both passwords required
            });
        }

        if (new_password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل', // Min 6 chars
            });
        }

        // Get current user with password
        const userResult = await query(
            'SELECT password_hash FROM users WHERE id = $1',
            [req.user.id]
        );

        const isValidPassword = await bcrypt.compare(current_password, userResult.rows[0].password_hash);

        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'كلمة المرور الحالية غير صحيحة', // Current password incorrect
            });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        const newHash = await bcrypt.hash(new_password, salt);

        // Update password
        await query(
            'UPDATE users SET password_hash = $1 WHERE id = $2',
            [newHash, req.user.id]
        );

        res.json({
            success: true,
            message: 'تم تغيير كلمة المرور بنجاح', // Password changed
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    login,
    refreshToken,
    getCurrentUser,
    changePassword,
};
