import express from 'express';
import validateRequest from '../../middlewares/validateRequest';
import { AuthController } from './auth.controller';
import { AuthValidation } from './auth.validation';
import authWithBinding from '../../middlewares/authWithBinding';

const router = express.Router();

router.post(
  '/signup',
  validateRequest(AuthValidation.signUpValidation),
  AuthController.signUp,
);

router.post(
  '/signin',
  validateRequest(AuthValidation.signInValidation),
  AuthController.signIn,
);

// Refresh access token using refresh token from cookie
router.post('/refresh-token', AuthController.refreshToken);

// Logout - requires authentication
router.post('/logout', authWithBinding(), AuthController.logout);

export const AuthRouter = router;
