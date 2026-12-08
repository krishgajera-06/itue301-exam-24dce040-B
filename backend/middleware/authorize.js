/**
 * Role-based authorization middleware factory.
 * Returns 403 Forbidden if the logged-in user's role is not in the allowed roles list.
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to perform this action.'
      });
    }
    next();
  };
};

module.exports = authorize;
