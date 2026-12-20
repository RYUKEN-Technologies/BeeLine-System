import mongoose from "mongoose";
import Customer from "../models/customer.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const CUSTOMER_TYPES = ["Individual", "Business"];
const CUSTOMER_STATUSES = ["Active", "Inactive"];

function isValidCustomerId(id) {
  return (
    typeof id === "string" &&
    OBJECT_ID_REGEX.test(id) &&
    mongoose.isValidObjectId(id)
  );
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function handleMongooseError(res, error, fallbackMessage) {
  if (error?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A customer with this NIC or registration number already exists",
    });
  }

  if (error?.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Customer validation failed",
      errors: Object.values(error.errors).map((err) => err.message),
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
}

// POST /api/customers
export async function createCustomer(req, res) {
  try {
    const {
      customerType,
      name,
      nicOrRegNo,
      address,
      contactNo,
      email,
      status,
    } = req.body || {};

    if (
      typeof customerType !== "string" ||
      !CUSTOMER_TYPES.includes(customerType.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer type must be Individual or Business",
      });
    }

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof nicOrRegNo !== "string" ||
      !nicOrRegNo.trim() ||
      typeof address !== "string" ||
      !address.trim() ||
      typeof contactNo !== "string" ||
      !contactNo.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    if (email !== undefined && typeof email !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid email format",
      });
    }

    if (
      status !== undefined &&
      (typeof status !== "string" || !CUSTOMER_STATUSES.includes(status.trim()))
    ) {
      return res.status(400).json({
        success: false,
        message: "Status must be Active or Inactive",
      });
    }

    const normalizedNic = nicOrRegNo.trim();
    const existingCustomer = await Customer.findOne({
      nicOrRegNo: normalizedNic,
    });

    if (existingCustomer) {
      return res.status(409).json({
        success: false,
        message: "A customer with this NIC or registration number already exists",
      });
    }

    const customer = await Customer.create({
      customerType: customerType.trim(),
      name: name.trim(),
      nicOrRegNo: normalizedNic,
      address: address.trim(),
      contactNo: contactNo.trim(),
      email: typeof email === "string" ? email.trim().toLowerCase() : "",
      status: status ? status.trim() : "Active",
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: customer,
    });
  } catch (error) {
    console.error("Create Customer Error:", error);
    return handleMongooseError(res, error, "Error creating customer");
  }
}

// GET /api/customers
export async function getCustomers(req, res) {
  try {
    const { search, customerType, status } = req.query;

    const filter = { isDeleted: false };

    if (
      typeof customerType === "string" &&
      CUSTOMER_TYPES.includes(customerType.trim())
    ) {
      filter.customerType = customerType.trim();
    }

    if (
      typeof status === "string" &&
      CUSTOMER_STATUSES.includes(status.trim())
    ) {
      filter.status = status.trim();
    }

    if (typeof search === "string" && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [
        { name: safeRegex },
        { nicOrRegNo: safeRegex },
        { contactNo: safeRegex },
      ];
    }

    const customers = await Customer.find(filter)
      .populate("createdBy", "fullName nameWithInitials role")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: customers,
    });
  } catch (error) {
    console.error("Get Customers Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching customers",
    });
  }
}

// GET /api/customers/:id
export async function getCustomerById(req, res) {
  try {
    const { id } = req.params;

    if (!isValidCustomerId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findOne({
      _id: id,
      isDeleted: false,
    }).populate("createdBy", "fullName nameWithInitials role");

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    console.error("Get Customer By ID Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching customer",
    });
  }
}

// PUT /api/customers/:id
export async function updateCustomer(req, res) {
  try {
    const { id } = req.params;

    if (!isValidCustomerId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const {
      customerType,
      name,
      nicOrRegNo,
      address,
      contactNo,
      email,
      status,
    } = req.body || {};

    const updates = {};

    if (customerType !== undefined) {
      if (
        typeof customerType !== "string" ||
        !CUSTOMER_TYPES.includes(customerType.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Customer type must be Individual or Business",
        });
      }
      updates.customerType = customerType.trim();
    }

    for (const [field, value] of [
      ["name", name],
      ["nicOrRegNo", nicOrRegNo],
      ["address", address],
      ["contactNo", contactNo],
    ]) {
      if (value !== undefined) {
        if (typeof value !== "string" || !value.trim()) {
          return res.status(400).json({
            success: false,
            message: `${field} cannot be empty`,
          });
        }
        updates[field] = value.trim();
      }
    }

    if (email !== undefined) {
      if (typeof email !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid email format",
        });
      }
      updates.email = email.trim().toLowerCase();
    }

    if (status !== undefined) {
      if (
        typeof status !== "string" ||
        !CUSTOMER_STATUSES.includes(status.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Status must be Active or Inactive",
        });
      }
      updates.status = status.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const customer = await Customer.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      data: customer,
    });
  } catch (error) {
    console.error("Update Customer Error:", error);
    return handleMongooseError(res, error, "Error updating customer");
  }
}

// DELETE /api/customers/:id (soft delete to preserve audit history)
export async function deleteCustomer(req, res) {
  try {
    const { id } = req.params;

    if (!isValidCustomerId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, status: "Inactive" } },
      { returnDocument: "after" }
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer deleted successfully",
    });
  } catch (error) {
    console.error("Delete Customer Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error deleting customer",
    });
  }
}
