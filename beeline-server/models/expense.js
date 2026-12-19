import mongoose from "mongoose";

// RECEIPT DOCUMENT SUB-SCHEMA (stored in MongoDB Atlas for now)
const receiptSchema = new mongoose.Schema(
  {
    data: {
      type: Buffer,
      required: [true, "Receipt image is required"],
      select: false,
    },
    mimeType: {
      type: String,
      required: true,
      enum: ["image/jpeg", "image/png", "image/webp"],
      trim: true,
    },
    fileName: {
      type: String,
      trim: true,
      default: "",
    },
    size: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { _id: false }
);

// MAIN EXPENSE / FINANCIAL TRANSACTION SCHEMA
const expenseSchema = new mongoose.Schema(
  {
    txnDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    txnType: {
      type: String,
      enum: ["Expense", "Income"],
      default: "Expense",
      required: true,
    },

    // Flexible string for now; add `enum: [...]` if client confirms a fixed list
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },

    amount: {
      type: Number,
      required: [true, "Amount is required"],
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: "Amount must be greater than 0",
      },
    },

    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },

    referenceNo: {
      type: String,
      trim: true,
      default: "",
    },

    // Mandatory single receipt photo stored as binary Buffer
    receipt: {
      type: receiptSchema,
      required: [true, "Receipt photo is required"],
    },

    // Logged-in user who recorded this expense (from req.user.id)
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Future-ready approval fields (TBC with client/Director Board)
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Approved",
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    approvalNote: {
      type: String,
      trim: true,
      default: "",
    },

    // Soft delete to preserve financial audit history
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster Expense List sorting and filtering
expenseSchema.index({ isDeleted: 1, txnDate: -1 });
expenseSchema.index({ category: 1, isDeleted: 1 });

const Expense = mongoose.model("Expense", expenseSchema);

export default Expense;
