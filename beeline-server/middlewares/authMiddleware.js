// Change allowed roles in one place if client updates rules (e.g. ["Admin", "Staff"])
export const EXPENSE_CREATE_ROLES = ["Admin"];
export const EXPENSE_VIEW_ROLES = ["Admin"];
export const CUSTOMER_CREATE_ROLES = ["admin", "staff", "Admin", "Staff"];
export const CUSTOMER_VIEW_ROLES = ["admin", "staff", "Admin", "Staff"];

export function requireAuth(req, res, next) {
  if (!req.user || !req.user.id) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  next();
}

export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to perform this action",
      });
    }

    next();
  };
}
