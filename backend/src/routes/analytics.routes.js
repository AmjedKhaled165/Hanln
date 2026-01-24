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

// --- New Role-Based Routes ---

/**
 * @route   GET /api/analytics/driver/me
 * @desc    Get driver's personal stats (Earnings only)
 * @access  Driver
 */
router.get('/driver/me', authorize('courier'), analyticsController.getDriverPersonalStats);

/**
 * @route   GET /api/analytics/manager/team
 * @desc    Get manager's team stats and financials
 * @access  Supervisor
 */
router.get('/manager/team', authorize('supervisor'), analyticsController.getManagerTeamStats);

/**
 * @route   GET /api/analytics/owner/global
 * @desc    Get global system stats (God Mode)
 * @access  Owner
 */
router.get('/owner/global', authorize('owner'), analyticsController.getOwnerGlobalStats);

module.exports = router;
