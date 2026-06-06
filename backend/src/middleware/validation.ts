import { body, param, query, validationResult } from 'express-validator';
import { Request, Response } from 'express';

export const validate = (req: Request, res: Response, next: Function): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return;
  }
  next();
};

export const registerValidation = [
  body('email').isEmail().normalizeEmail(),
  body('name').isLength({ min: 2, max: 100 }),
  body('password').isLength({ min: 6 }),
  body('role').isIn(['owner', 'tenant']),
];

export const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
];

export const propertyValidation = [
  body('location.landmark').notEmpty(),
  body('location.area').notEmpty(),
  body('location.city').notEmpty(),
  body('location.district').notEmpty(),
  body('type').isIn(['room', 'flat']),
  body('no_of_rooms').isInt({ min: 0 }),
  body('no_of_flats').isInt({ min: 0 }),
];

export const roomValidation = [
  body('property_id').isUUID(),
  body('size').notEmpty(),
  body('rent_price').isFloat({ min: 0 }),
  body('expected_tenant.gender').isIn(['male', 'female', 'any']),
  body('expected_tenant.marital_status').isIn(['bachelor', 'married', 'any']),
  body('expected_tenant.occupation').isIn(['student', 'working', 'any']),
  body('expected_tenant.max_roommates').isInt({ min: 0 }),
];

export const flatValidation = [
  body('property_id').isUUID(),
  body('rent_price').isFloat({ min: 0 }),
  body('no_of_rooms').isInt({ min: 1 }),
  body('bathrooms').isInt({ min: 0 }),
  body('kitchens').isInt({ min: 0 }),
  body('tenant_expectations.type').isIn(['family', 'individuals', 'any']),
  body('tenant_expectations.max_flatmates').isInt({ min: 0 }),
];