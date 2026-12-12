const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const bookings = require('../controllers/bookingController');

const router = express.Router();
router.get('/me', requireAuth, asyncHandler(bookings.myBookings));
router.get('/', requireAuth, requireAdmin, asyncHandler(bookings.allBookings));
router.post('/:id/cancel', requireAuth, asyncHandler(bookings.cancelBooking));

module.exports = router;
