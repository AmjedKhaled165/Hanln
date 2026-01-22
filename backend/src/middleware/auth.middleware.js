const jwt = require('jsonwebtoken');
const config = require('../config');
const { query } = require('../config/database');

/**
 * Authenticate JWT token
 */
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'لم يتم توفير رمز المصادقة', // No auth token provided
            });
        }

        const token = authHeader.split(' ')[1];

        const decoded = jwt.verify(token, config.jwt.secret);

        // Get user from database
        const result = await query(
            'SELECT id, uuid, username, name_ar, phone, role, supervisor_id, is_active FROM users WHERE id = $1',
            [decoded.userId]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'المستخدم غير موجود', // User not found
            });
        }

        const user = result.rows[0];

        if (!user.is_active) {
            return res.status(401).json({
                success: false,
                message: 'الحساب غير مفعل', // Account is inactive
            });
        }

        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
};

/**
 * Authorize specific roles
 * @param  {...string} roles - Allowed roles
 */
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'يجب تسجيل الدخول أولاً', // Must login first
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'ليس لديك صلاحية للوصول لهذا المورد', // Not authorized
            });
        }

        next();
    };
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, config.jwt.secret);

        const result = await query(
            'SELECT id, uuid, username, name_ar, phone, role, supervisor_id, is_active FROM users WHERE id = $1',
            [decoded.userId]
        );

        if (result.rows.length > 0 && result.rows[0].is_active) {
            req.user = result.rows[0];
        }

        next();
    } catch (error) {
        // Ignore errors and continue without auth
        next();
    }
};

module.exports = {
    authenticate,
    authorize,
    optionalAuth,
};
