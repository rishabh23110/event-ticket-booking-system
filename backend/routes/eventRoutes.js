const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const events = require('../controllers/eventController');
const bookings = require('../controllers/bookingController');

const router = express.Router();
router.get('/search', asyncHandler(events.searchEvents));
router.get('/', asyncHandler(events.listEvents));
router.get('/:id', asyncHandler(events.getEvent));
router.post('/', requireAuth, requireAdmin, asyncHandler(events.createEvent));
router.put('/:id', requireAuth, requireAdmin, asyncHandler(events.updateEvent));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(events.deleteEvent));
router.post('/:id/add-seats', requireAuth, requireAdmin, asyncHandler(events.addSeats));
router.post('/:id/book', requireAuth, asyncHandler(bookings.bookTickets));

module.exports = router;
