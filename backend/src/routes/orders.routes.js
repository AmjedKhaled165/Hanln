const express = require('express');
const router = express.Router();
const ordersController = require('../controllers/orders.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const {
    createOrderValidation,
    updateOrderStatusValidation,
    assignCourierValidation,
    updateItemValidation,
    validate,
} = require('../middleware/validation.middleware');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/orders
 * @desc    Get orders (filtered by role: owner sees all, supervisor sees their own, courier sees assigned)
 * @access  All authenticated users
 */
router.get('/', ordersController.getOrders);

/**
 * @route   GET /api/orders/my-orders
 * @desc    Get orders assigned to the current courier
 * @access  Courier
 */
router.get('/my-orders', ordersController.getCourierOrders);

/**
 * @route   GET /api/orders/:id
 * @desc    Get single order by ID
 * @access  All authenticated users (with role-based filtering)
 */
router.get('/:id', ordersController.getOrderById);

/**
 * @route   POST /api/orders
 * @desc    Create new order
 * @access  Owner, Supervisor
 */
router.post('/', authorize('owner', 'supervisor'), createOrderValidation, validate, ordersController.createOrder);

/**
 * @route   PUT /api/orders/:id
 * @desc    Update order details
 * @access  Owner, Supervisor
 */
router.put('/:id', authorize('owner', 'supervisor'), ordersController.updateOrder);

/**
 * @route   PATCH /api/orders/:id/status
 * @desc    Update order status
 * @access  All (with restrictions based on role)
 */
router.patch('/:id/status', updateOrderStatusValidation, validate, ordersController.updateOrderStatus);

/**
 * @route   POST /api/orders/:id/assign
 * @desc    Assign courier to order
 * @access  Owner, Supervisor
 */
router.post('/:id/assign', authorize('owner', 'supervisor'), assignCourierValidation, validate, ordersController.assignCourier);

/**
 * @route   DELETE /api/orders/:id
 * @desc    Cancel order
 * @access  Owner, Supervisor
 */
router.delete('/:id', authorize('owner', 'supervisor'), ordersController.cancelOrder);

/**
 * @route   DELETE /api/orders/:id/permanent
 * @desc    Delete order permanently
 * @access  Owner only
 */
router.delete('/:id/permanent', authorize('owner'), ordersController.deleteOrderPermanently);

/**
 * @route   PATCH /api/orders/:orderId/items/:itemId
 * @desc    Update order item (quantity/price) - for courier
 * @access  Courier (assigned only)
 */
router.patch('/:orderId/items/:itemId', updateItemValidation, validate, ordersController.updateOrderItem);

/**
 * @route   POST /api/orders/:id/invoice
 * @desc    Generate invoice PDF
 * @access  Courier (assigned only), Supervisor, Owner
 */
router.post('/:id/invoice', ordersController.generateInvoice);

/**
 * @route   GET /api/orders/:id/invoice
 * @desc    Download invoice PDF
 * @access  All authenticated users
 */
router.get('/:id/invoice', ordersController.getInvoice);

/**
 * @route   PATCH /api/orders/:id/items
 * @desc    Update all order items prices
 * @access  Courier (assigned only)
 */
router.patch('/:id/items', ordersController.updateOrderItemPrices);

/**
 * @route   POST /api/orders/:id/complete
 * @desc    Complete order delivery
 * @access  Courier (assigned only)
 */
router.post('/:id/complete', ordersController.completeOrder);

module.exports = router;
