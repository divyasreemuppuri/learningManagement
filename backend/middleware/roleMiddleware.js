const ApiError = require('../utils/ApiError');

/**
 * Restricts route access to users whose verified database role is in the allowed list.
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(403, `Access denied. Required role: ${allowedRoles.join(' or ')}.`)
    );
  }

  next();
};

module.exports = {
  authorize,
};
