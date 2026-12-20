import mongoose from "mongoose";
import Expense from "../models/expense.js";
import { ALLOWED_MIME_TYPES } from "../middlewares/upload.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

function isValidExpenseId(id) {
  return (
    typeof id === "string" &&
    OBJECT_ID_REGEX.test(id) &&
    mongoose.isValidObjectId(id)
  );
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatExpense(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  if (obj.receipt) {
    delete obj.receipt.data;
    obj.receipt.url = `/api/expenses/${obj._id}/receipt`;
  }
  return obj;
}

// POST /api/expenses (multipart/form-data with required `receipt` image)
export async function createExpense(req, res) {
  try {
    const { category, amount, description, txnDate, referenceNo } =
      req.body || {};

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Receipt photo is required",
      });
    }

    if (typeof category !== "string" || !category.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category is required",
      });
    }

    if (typeof description !== "string" || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Description is required",
      });
    }

    if (typeof amount !== "string" && typeof amount !== "number") {
      return res.status(400).json({
        success: false,
        message: "Amount is required",
      });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a valid number greater than 0",
      });
    }

    let parsedDate = new Date();
    if (txnDate !== undefined && txnDate !== "") {
      if (typeof txnDate !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid transaction date",
        });
      }
      parsedDate = new Date(txnDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid transaction date",
        });
      }
    }

    const expense = await Expense.create({
      txnDate: parsedDate,
      txnType: "Expense",
      category: category.trim(),
      amount: numericAmount,
      description: description.trim(),
      referenceNo: typeof referenceNo === "string" ? referenceNo.trim() : "",
      receipt: {
        data: req.file.buffer,
        mimeType: req.file.mimetype,
        fileName: req.file.originalname || "",
        size: req.file.size || req.file.buffer.length,
      },
      recordedBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Expense added successfully",
      data: formatExpense(expense),
    });
  } catch (error) {
    console.error("Create Expense Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error adding expense",
    });
  }
}

// GET /api/expenses (list without binary image bytes)
export async function getExpenses(req, res) {
  try {
    const { category, status, search, startDate, endDate } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const filter = {
      isDeleted: false,
      txnType: "Expense",
    };

    if (typeof category === "string" && category.trim()) {
      filter.category = category.trim();
    }

    if (
      typeof status === "string" &&
      ["Pending", "Approved", "Rejected"].includes(status)
    ) {
      filter.status = status;
    }

    if (startDate || endDate) {
      filter.txnDate = {};
      if (typeof startDate === "string" && startDate.trim()) {
        const start = new Date(startDate);
        if (Number.isNaN(start.getTime())) {
          return res
            .status(400)
            .json({ success: false, message: "Invalid startDate" });
        }
        filter.txnDate.$gte = start;
      }
      if (typeof endDate === "string" && endDate.trim()) {
        const end = new Date(endDate);
        if (Number.isNaN(end.getTime())) {
          return res
            .status(400)
            .json({ success: false, message: "Invalid endDate" });
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
          end.setUTCHours(23, 59, 59, 999);
        }
        filter.txnDate.$lte = end;
      }
    }

    if (typeof search === "string" && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [
        { description: safeRegex },
        { referenceNo: safeRegex },
        { category: safeRegex },
      ];
    }

    const [expenses, totalCount, totalResult] = await Promise.all([
      Expense.find(filter)
        .populate("recordedBy", "fullName nameWithInitials role")
        .sort({ txnDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Expense.countDocuments(filter),
      Expense.aggregate([
        { $match: filter },
        { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      data: expenses.map(formatExpense),
      summary: {
        totalCount,
        totalAmount: totalResult[0]?.totalAmount || 0,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit) || 1,
      },
    });
  } catch (error) {
    console.error("Get Expenses Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching expenses",
    });
  }
}

// GET /api/expenses/:id (single expense metadata without image bytes)
export async function getExpenseById(req, res) {
  try {
    const { id } = req.params;

    if (!isValidExpenseId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    const expense = await Expense.findOne({ _id: id, isDeleted: false }).populate(
      "recordedBy",
      "fullName nameWithInitials role"
    );

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: formatExpense(expense),
    });
  } catch (error) {
    console.error("Get Expense By ID Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching expense",
    });
  }
}

// GET /api/expenses/:id/receipt (serves raw receipt image bytes)
export async function getExpenseReceipt(req, res) {
  try {
    const { id } = req.params;

    if (!isValidExpenseId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    const expense = await Expense.findOne({ _id: id, isDeleted: false }).select(
      "+receipt.data receipt.mimeType receipt.fileName"
    );

    if (!expense || !expense.receipt || !expense.receipt.data) {
      return res.status(404).json({
        success: false,
        message: "Receipt not found",
      });
    }

    const contentType = ALLOWED_MIME_TYPES.includes(expense.receipt.mimeType)
      ? expense.receipt.mimeType
      : null;

    if (!contentType) {
      return res.status(500).json({
        success: false,
        message: "Unsupported receipt image format",
      });
    }

    res.set("Content-Type", contentType);
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Content-Disposition", "inline");
    return res.status(200).send(expense.receipt.data);
  } catch (error) {
    console.error("Get Expense Receipt Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching receipt image",
    });
  }
}

// DELETE /api/expenses/:id (soft delete to preserve audit trail & receipt)
export async function deleteExpense(req, res) {
  try {
    const { id } = req.params;

    if (!isValidExpenseId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    const expense = await Expense.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true } },
      { returnDocument: "after" }
    );

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense deleted successfully",
    });
  } catch (error) {
    console.error("Delete Expense Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error deleting expense",
    });
  }
}
