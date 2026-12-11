const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Checks express-validator results and throws 422 ApiError if invalid.
 */
const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    return next(new ApiError(422, errors[0]?.message || 'Validation failed', errors));
  }
  next();
};

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 */
const validateObjectId = (...paramNames) => (req, res, next) => {
  const paramsToCheck = paramNames.length > 0 ? paramNames : ['id'];
  for (const param of paramsToCheck) {
    const value = req.params[param];
    if (value && !mongoose.Types.ObjectId.isValid(value)) {
      return next(new ApiError(400, `Invalid ${param} identifier`));
    }
  }
  next();
};

module.exports = {
  validateRequest,
  validateObjectId,
};
