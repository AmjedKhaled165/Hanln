/**
 * Global error handling middleware
 */

const errorHandler = (err, req, res, next) => {
    console.error('❌ Error:', err.message);
    console.error(err.stack);

    // Default error
    let statusCode = err.statusCode || 500;
    let message = err.message || 'خطأ في الخادم'; // Server error

    // Validation errors
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = 'بيانات غير صالحة'; // Invalid data
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'رمز المصادقة غير صالح'; // Invalid token
    }

    if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً'; // Session expired
    }

    // Database errors
    if (err.code === '23505') {
        statusCode = 409;
        message = 'هذا السجل موجود بالفعل'; // Record already exists
    }

    if (err.code === '23503') {
        statusCode = 400;
        message = 'مرجع غير صالح'; // Invalid reference
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};

/**
 * Not found handler
 */
const notFoundHandler = (req, res) => {
    res.status(404).json({
        success: false,
        message: 'المورد غير موجود', // Resource not found
    });
};

module.exports = {
    errorHandler,
    notFoundHandler,
};
