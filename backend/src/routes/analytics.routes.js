const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analytics.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

// All routes require authentication and owner/supervisor role
router.use(authenticate);

/**
 * @route   GET /api/analytics/dashboard
 * @desc    Get dashboard summary (counts, recent activity)
 * @access  Owner, Supervisor
 */
router.get('/dashboard', authorize('owner', 'supervisor'), analyticsController.getDashboard);

/**
 * @route   GET /api/analytics/orders
 * @desc    Get order statistics (daily/weekly/monthly)
 * @access  Owner, Supervisor
 */
router.get('/orders', authorize('owner', 'supervisor'), analyticsController.getOrderStats);

/**
 * @route   GET /api/analytics/couriers
 * @desc    Get courier performance metrics
 * @access  Owner, Supervisor
 */
router.get('/couriers', authorize('owner', 'supervisor'), analyticsController.getCourierStats);

/**
 * @route   GET /api/analytics/revenue
 * @desc    Get revenue breakdown (by customer, by supervisor, by period)
 * @access  Owner only
 */
router.get('/revenue', authorize('owner'), analyticsController.getRevenueStats);

/**
 * @route   GET /api/analytics/customers
 * @desc    Get top customers by order count/value
 * @access  Owner, Supervisor
 */
router.get('/customers', authorize('owner', 'supervisor'), analyticsController.getCustomerStats);

module.exports = router;
