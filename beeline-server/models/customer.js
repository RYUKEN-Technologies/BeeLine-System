import mongoose from "mongoose";

// CUSTOMER SCHEMA (Individual or Business borrowers/clients)
const customerSchema = new mongoose.Schema(
  {
    customerType: {
      type: String,
      enum: ["Individual", "Business"],
      required: [true, "Customer type is required"],
    },

    name: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
    },

    nicOrRegNo: {
      type: String,
      required: [true, "NIC or registration number is required"],
      unique: true,
      trim: true,
    },

    address: {
      type: String,
      required: [true, "Address is required"],
      trim: true,
    },

    contactNo: {
      type: String,
      required: [true, "Contact number is required"],
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    // Soft delete to preserve financial and customer audit history
    isDeleted: {
      type: Boolean,
      default: false,
    },

    // Logged-in user who created this customer record (from req.user.id)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster filtering and sorting
customerSchema.index({ isDeleted: 1, createdAt: -1 });
customerSchema.index({ customerType: 1, status: 1, isDeleted: 1 });

const Customer = mongoose.model("Customer", customerSchema);

export default Customer;
