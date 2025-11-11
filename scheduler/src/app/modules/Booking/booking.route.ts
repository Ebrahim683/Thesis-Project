import express from 'express';
import authWithBinding from '../../middlewares/authWithBinding';
import validateRequest from '../../middlewares/validateRequest';
import { BookingController } from './booking.controller';
import { BookingZodValidation } from './booking.validation';

const router = express.Router();

// Public routes
router.get('/available-slots', BookingController.getAvailableSlots);

// Protected routes - require secure authentication with token binding
router.post(
  '/',
  authWithBinding(),
  validateRequest(BookingZodValidation.createBookingValidation),
  BookingController.createNewBooking,
);
router.get('/', authWithBinding(), BookingController.getAllBooking);
router.get('/groupBy', authWithBinding(), BookingController.listBookingsGroupedByResource);
router.delete('/:id', authWithBinding(), BookingController.cancelBooking);
router.patch(
  '/:id',
  authWithBinding(),
  validateRequest(BookingZodValidation.updateBookingValidation),
  BookingController.updateBooking,
);

export const BookingRoutes = router;
