import express from "express";
import {
  createExpense,
  getExpenses,
  getExpenseById,
  getExpenseReceipt,
  deleteExpense,
} from "../controllers/expenseController.js";
import {
  requireRoles,
  EXPENSE_CREATE_ROLES,
  EXPENSE_VIEW_ROLES,
} from "../middlewares/authMiddleware.js";
import { uploadReceiptMiddleware } from "../middlewares/upload.js";

const expenseRouter = express.Router();

// POST /api/expenses -> create expense with mandatory receipt photo
expenseRouter.post(
  "/",
  requireRoles(...EXPENSE_CREATE_ROLES),
  uploadReceiptMiddleware,
  createExpense
);

// GET /api/expenses -> list expenses (with optional filters, search, pagination)
expenseRouter.get("/", requireRoles(...EXPENSE_VIEW_ROLES), getExpenses);

// GET /api/expenses/:id/receipt -> view/download receipt image
expenseRouter.get(
  "/:id/receipt",
  requireRoles(...EXPENSE_VIEW_ROLES),
  getExpenseReceipt
);

// GET /api/expenses/:id -> get a single expense
expenseRouter.get("/:id", requireRoles(...EXPENSE_VIEW_ROLES), getExpenseById);

// DELETE /api/expenses/:id -> soft delete expense
expenseRouter.delete(
  "/:id",
  requireRoles(...EXPENSE_CREATE_ROLES),
  deleteExpense
);

export default expenseRouter;
