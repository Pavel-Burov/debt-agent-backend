import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';

export const validateCreateOrder = (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    phone: Joi.string().optional(),
    country: Joi.string().length(2).optional(),
    state: Joi.string().optional(),
    userAgent: Joi.string().optional(),
    ipAddress: Joi.string().optional()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details[0].message
    });
  }

  next();
};

export const validateUpdateOrderTariff = (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    amount: Joi.number().positive().required(),
    promoCode: Joi.string().optional().allow('')
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details[0].message
    });
  }

  next();
};

export const validatePromoCode = (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    code: Joi.string().required()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details[0].message
    });
  }

  next();
};

export const validateSupportMessage = (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    orderId: Joi.string().uuid().optional(),
    email: Joi.string().email().optional(),
    phone: Joi.string().optional(),
    country: Joi.string().length(2).optional(),
    state: Joi.string().optional(),
    message: Joi.string().min(1).max(1000).required(),
    isFromUser: Joi.boolean().default(true)
  }).or('orderId', 'email');

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details[0].message
    });
  }

  next();
};

export const validateOrderSearch = (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    email: Joi.string().email().optional(),
    status: Joi.string().valid('PENDING', 'PAID', 'CANCELLED', 'REFUNDED').optional(),
    country: Joi.string().length(2).optional(),
    promoCode: Joi.string().optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20)
  });

  const { error, value } = schema.validate(req.query);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details[0].message
    });
  }

  req.query = value;
  next();
};