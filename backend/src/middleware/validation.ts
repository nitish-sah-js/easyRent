import { body, validationResult } from 'express-validator';
import { NextFunction, Request, Response } from 'express';

export const validate = (req: Request, res: Response, next: NextFunction): void => {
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
  body('title').trim().isLength({ min: 2, max: 255 }),
  body('description').trim().isLength({ min: 1 }),
  body('rent').isFloat({ min: 0 }),
  body('latitude').isFloat({ min: -90, max: 90 }),
  body('longitude').isFloat({ min: -180, max: 180 }),
  body('address').trim().notEmpty(),
  body('area').trim().notEmpty(),
  body('city').trim().notEmpty(),
  body('district').trim().notEmpty(),
  body('location.landmark').optional().notEmpty(),
  body('location.area').optional().notEmpty(),
  body('location.city').optional().notEmpty(),
  body('location.district').optional().notEmpty(),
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
  body('title').optional().trim().isLength({ min: 2, max: 255 }),
  body('description').optional().trim().isLength({ min: 1 }),
  body('rent').optional().isFloat({ min: 0 }),
  body('latitude').optional().isFloat({ min: -90, max: 90 }),
  body('longitude').optional().isFloat({ min: -180, max: 180 }),
  body('address').optional().trim().notEmpty(),
  body('area').optional().trim().notEmpty(),
  body('city').optional().trim().notEmpty(),
  body('district').optional().trim().notEmpty(),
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
