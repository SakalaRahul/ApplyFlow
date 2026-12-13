import { Router } from 'express';
import { body, query, param, validationResult } from 'express-validator';
import authMiddleware from '../middleware/authMiddleware.js';
import {
  createApplication,
  deleteApplication,
  getApplication,
  isValidObjectId,
  listApplications,
  updateApplication,
} from '../controllers/applicationController.js';

const router = Router();
router.use(authMiddleware);

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  return res.status(400).json({
    success: false,
    errors: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
  });
};

const forbiddenKeys = ['user', '_id', '__v', 'createdAt', 'updatedAt'];
const rejectForbiddenKeys = (req, res, next) => {
  const bodyValue = req.body || {};
  const allowedKeys = new Set(['company', 'position', 'location', 'status', 'jobType', 'salary', 'jobUrl', 'appliedDate', 'notes']);
  for (const key of Object.keys(bodyValue)) {
    if (forbiddenKeys.includes(key) || !allowedKeys.has(key)) {
      return res.status(400).json({
        success: false,
        errors: [{ field: key, message: `Field ${key} is not allowed.` }],
      });
    }
  }
  return next();
};

const requiredString = (field) => body(field).isString().withMessage(`${field} must be a string.`).bail().trim().notEmpty().withMessage(`${field} is required.`);
const optionalString = (field) => body(field).optional().isString().withMessage(`${field} must be a string.`);
const statusRule = body('status').optional().isIn(['Applied', 'Interview', 'Selected', 'Rejected']).withMessage('Invalid status.');
const jobTypeRule = body('jobType').optional().isIn(['Full-time', 'Internship', 'Contract']).withMessage('Invalid job type.');
const optionalFields = [
  optionalString('location'),
  optionalString('notes'),
  body('salary').optional().isFloat({ min: 0 }).withMessage('Salary must be a nonnegative number.').toFloat(),
  body('jobUrl').optional({ values: 'falsy' }).isURL().withMessage('Job URL must be valid.'),
  body('appliedDate').optional().isISO8601().withMessage('Applied date must be a valid date.').toDate(),
  statusRule,
  jobTypeRule,
];
const createValidation = [rejectForbiddenKeys, requiredString('company'), requiredString('position'), ...optionalFields, validateRequest];
const updateValidation = [rejectForbiddenKeys, requiredString('company'), requiredString('position'), ...optionalFields, validateRequest];
const idValidation = [param('id').custom((value) => isValidObjectId(value)).withMessage('Invalid application ID.'), validateRequest];

router.post('/', createValidation, createApplication);
router.get(
  '/',
  [
    query('search').optional().isString().isLength({ max: 100 }).withMessage('Search must be at most 100 characters.'),
    query('status').optional().isIn(['Applied', 'Interview', 'Selected', 'Rejected']).withMessage('Invalid status.'),
    query('sort').optional().isIn(['asc', 'desc']).withMessage('Sort must be asc or desc.'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.'),
    validateRequest,
  ],
  listApplications,
);
router.get('/:id', idValidation, getApplication);
router.put('/:id', idValidation.slice(0, 1), updateValidation, idValidation.at(-1), updateApplication);
router.delete('/:id', idValidation, deleteApplication);

export default router;
