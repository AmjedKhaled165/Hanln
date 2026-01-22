const express = require('express');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { createUserValidation, validate } = require('../middleware/validation.middleware');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/users
 * @desc    Get all users (filtered by role query param)
 * @access  Owner, Supervisor
 */
router.get('/', authorize('owner', 'supervisor'), usersController.getUsers);

/**
 * @route   GET /api/users/:id
 * @desc    Get single user by ID
 * @access  Owner, Supervisor
 */
router.get('/:id', authorize('owner', 'supervisor'), usersController.getUserById);

/**
 * @route   POST /api/users
 * @desc    Create new user (supervisor or courier)
 * @access  Owner only
 */
router.post('/', authorize('owner', 'supervisor'), createUserValidation, validate, usersController.createUser);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user
 * @access  Owner only
 */
router.put('/:id', authorize('owner'), usersController.updateUser);

/**
 * @route   DELETE /api/users/:id
 * @desc    Deactivate user (soft delete)
 * @access  Owner only
 */
router.delete('/:id', authorize('owner'), usersController.deleteUser);

/**
 * @route   PATCH /api/users/:id/availability
 * @desc    Toggle courier availability
 * @access  Courier (self only), Supervisor, Owner
 */
router.patch('/:id/availability', usersController.toggleAvailability);

/**
 * @route   GET /api/users/couriers/available
 * @desc    Get available couriers for assignment
 * @access  Supervisor, Owner
 */
router.get('/couriers/available', authorize('owner', 'supervisor'), usersController.getAvailableCouriers);

module.exports = router;
