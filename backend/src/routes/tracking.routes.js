const express = require('express');
const router = express.Router();
const trackingController = require('../controllers/tracking.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');
const { locationUpdateValidation, validate } = require('../middleware/validation.middleware');

/**
 * @route   POST /api/tracking/location
 * @desc    Update courier location
 * @access  Courier only
 */
router.post('/location', authenticate, locationUpdateValidation, validate, trackingController.updateLocation);

/**
 * @route   GET /api/tracking/:token
 * @desc    Get order location by tracking token (public for customers)
 * @access  Public
 */
router.get('/:token', optionalAuth, trackingController.getOrderLocation);

/**
 * @route   GET /api/tracking/order/:orderId
 * @desc    Get tracking history for an order
 * @access  Authenticated users
 */
router.get('/order/:orderId', authenticate, trackingController.getTrackingHistory);

/**
 * @route   GET /api/tracking/courier/:courierId/current
 * @desc    Get courier's current location
 * @access  Owner, Supervisor
 */
router.get('/courier/:courierId/current', authenticate, trackingController.getCourierLocation);

module.exports = router;
