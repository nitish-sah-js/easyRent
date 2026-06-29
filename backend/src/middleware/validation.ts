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
  body('rent_price').isFloat({ min: 0 }),
  body('expected_tenant.gender').isIn(['male', 'female', 'any']),
  body('expected_tenant.household').isIn(['individual', 'family', 'any']),
  body('expected_tenant.marital_status').isIn(['bachelor', 'married', 'any']),
  body('expected_tenant.max_roommates').isInt({ min: 0 }),
];

export const flatValidation = [
  body('property_id').isUUID(),
  body('rent_price').isFloat({ min: 0 }),
  body('no_of_rooms').isInt({ min: 1 }),
  body('tenant_expectations.type').isIn(['individual', 'family', 'any']),
  body('tenant_expectations.marital_status').isIn(['bachelor', 'married', 'any']),
  body('tenant_expectations.max_flatmates').isInt({ min: 0 }),
];

export const propertyUpdateValidation = [
  body('location.landmark').optional().notEmpty(),
  body('location.area').optional().notEmpty(),
  body('location.city').optional().notEmpty(),
  body('location.district').optional().notEmpty(),
  body('type').optional().isIn(['room', 'flat']),
  body('no_of_rooms').optional().isInt({ min: 0 }),
  body('no_of_flats').optional().isInt({ min: 0 }),
];

export const roomUpdateValidation = [
  body('rent_price').optional().isFloat({ min: 0 }),
  body('expected_tenant.gender').optional().isIn(['male', 'female', 'any']),
  body('expected_tenant.household').optional().isIn(['individual', 'family', 'any']),
  body('expected_tenant.marital_status').optional().isIn(['bachelor', 'married', 'any']),
  body('expected_tenant.max_roommates').optional().isInt({ min: 0 }),
];

export const flatUpdateValidation = [
  body('rent_price').optional().isFloat({ min: 0 }),
  body('no_of_rooms').optional().isInt({ min: 1 }),
  body('tenant_expectations.type').optional().isIn(['individual', 'family', 'any']),
  body('tenant_expectations.marital_status').optional().isIn(['bachelor', 'married', 'any']),
  body('tenant_expectations.max_flatmates').optional().isInt({ min: 0 }),
];