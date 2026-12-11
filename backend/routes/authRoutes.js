import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { getCurrentUser, login, register } from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors
        .array()
        .map(({ path, msg }) => ({ field: path, message: msg })),
    });
  }

  return next();
};

const emailValidation = body('email')
  .isString()
  .withMessage('Email must be a string.')
  .bail()
  .trim()
  .isEmail()
  .withMessage('A valid email is required.')
  .bail()
  .normalizeEmail({ gmail_remove_dots: false, gmail_remove_subaddress: false });

const passwordValidation = body('password')
  .isString()
  .withMessage('Password must be a string.')
  .bail()
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters long.')
  .bail()
  .custom((password) => Buffer.byteLength(password, 'utf8') <= 72)
  .withMessage('Password must not exceed 72 bytes.');

router.post(
  '/register',
  emailValidation,
  passwordValidation,
  validateRequest,
  register,
);

router.post(
  '/login',
  emailValidation,
  passwordValidation,
  validateRequest,
  login,
);

router.get('/me', authMiddleware, getCurrentUser);

export default router;