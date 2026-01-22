const { body, param, query: queryValidator, validationResult } = require('express-validator');

/**
 * Handle validation results
 */
const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'بيانات غير صالحة', // Invalid data
            errors: errors.array().map(err => ({
                field: err.path,
                message: err.msg,
            })),
        });
    }

    next();
};

/**
 * Login validation rules
 */
const loginValidation = [
    body('username')
        .trim()
        .notEmpty()
        .withMessage('اسم المستخدم مطلوب'), // Username required
    body('password')
        .notEmpty()
        .withMessage('كلمة المرور مطلوبة'), // Password required
    body('role')
        .optional()
        .isIn(['owner', 'supervisor', 'courier'])
        .withMessage('نوع المستخدم غير صالح'), // Invalid role
];

/**
 * Create user validation rules
 */
const createUserValidation = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 50 })
        .withMessage('اسم المستخدم يجب أن يكون بين 3 و 50 حرف'),
    body('password')
        .isLength({ min: 6 })
        .withMessage('كلمة المرور يجب أن تكون 6 أحرف على الأقل'),
    body('name_ar')
        .trim()
        .notEmpty()
        .withMessage('الاسم بالعربية مطلوب'),
    body('phone')
        .optional()
        .matches(/^\+?[0-9]{10,15}$/)
        .withMessage('رقم الهاتف غير صالح'),
    body('role')
        .isIn(['supervisor', 'courier'])
        .withMessage('نوع المستخدم غير صالح'),
    body('supervisor_id')
        .optional()
        .isInt()
        .withMessage('معرف المشرف غير صالح'),
];

/**
 * Create order validation rules
 */
const createOrderValidation = [
    body('customer_name')
        .trim()
        .notEmpty()
        .withMessage('اسم العميل مطلوب'),
    body('customer_phone')
        .notEmpty()
        .withMessage('رقم هاتف العميل مطلوب'),
    body('delivery_address')
        .trim()
        .notEmpty()
        .withMessage('عنوان التوصيل مطلوب'),
    body('delivery_fee')
        .isFloat({ min: 0 })
        .withMessage('رسوم التوصيل يجب أن تكون رقم صالح'),
    body('items')
        .isArray({ min: 1 })
        .withMessage('يجب إضافة منتج واحد على الأقل'),
    body('items.*.name')
        .optional()
        .trim(),
    body('items.*.name_ar')
        .optional()
        .trim(),
    body('items.*.quantity')
        .optional()
        .isInt({ min: 1 })
        .withMessage('الكمية يجب أن تكون رقم صحيح'),
    body('items.*.unit_price')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('السعر يجب أن يكون رقم صالح'),
    body('items.*.price')
        .optional(),
    body('courier_id')
        .optional()
        .isInt()
        .withMessage('معرف المندوب غير صالح'),
];

/**
 * Update order status validation
 */
const updateOrderStatusValidation = [
    param('id')
        .isInt()
        .withMessage('معرف الطلب غير صالح'),
    body('status')
        .isIn(['pending', 'assigned', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled'])
        .withMessage('حالة الطلب غير صالحة'),
];

/**
 * Assign courier validation
 */
const assignCourierValidation = [
    param('id')
        .isInt()
        .withMessage('معرف الطلب غير صالح'),
    body('courier_id')
        .isInt()
        .withMessage('معرف السائق غير صالح'),
];

/**
 * Update item validation (for courier)
 */
const updateItemValidation = [
    param('orderId')
        .isInt()
        .withMessage('معرف الطلب غير صالح'),
    param('itemId')
        .isInt()
        .withMessage('معرف المنتج غير صالح'),
    body('quantity')
        .optional()
        .isInt({ min: 0 })
        .withMessage('الكمية يجب أن تكون رقم صحيح'),
    body('unit_price')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('السعر يجب أن يكون رقم صالح'),
];

/**
 * Location update validation
 */
const locationUpdateValidation = [
    body('latitude')
        .isFloat({ min: -90, max: 90 })
        .withMessage('خط العرض غير صالح'),
    body('longitude')
        .isFloat({ min: -180, max: 180 })
        .withMessage('خط الطول غير صالح'),
    body('order_id')
        .optional()
        .isInt()
        .withMessage('معرف الطلب غير صالح'),
];

module.exports = {
    validate,
    loginValidation,
    createUserValidation,
    createOrderValidation,
    updateOrderStatusValidation,
    assignCourierValidation,
    updateItemValidation,
    locationUpdateValidation,
};
