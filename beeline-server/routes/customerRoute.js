import express from "express";
import {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
} from "../controllers/customerController.js";
import {
  requireRoles,
  CUSTOMER_CREATE_ROLES,
  CUSTOMER_VIEW_ROLES,
} from "../middlewares/authMiddleware.js";

const customerRouter = express.Router();

// POST /api/customers -> create customer
customerRouter.post(
  "/",
  requireRoles(...CUSTOMER_CREATE_ROLES),
  createCustomer
);

// GET /api/customers -> list active customers (with optional search, customerType, status)
customerRouter.get("/", requireRoles(...CUSTOMER_VIEW_ROLES), getCustomers);

// GET /api/customers/:id -> get a single customer
customerRouter.get(
  "/:id",
  requireRoles(...CUSTOMER_VIEW_ROLES),
  getCustomerById
);

// PUT /api/customers/:id -> update customer details
customerRouter.put(
  "/:id",
  requireRoles(...CUSTOMER_CREATE_ROLES),
  updateCustomer
);

// DELETE /api/customers/:id -> soft delete customer
customerRouter.delete(
  "/:id",
  requireRoles(...CUSTOMER_CREATE_ROLES),
  deleteCustomer
);

export default customerRouter;
