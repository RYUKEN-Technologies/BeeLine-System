import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/user.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const MARITAL_STATUSES = ["Married", "Single"];
const BCRYPT_SALT_ROUNDS = 12;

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

function parseValidDate(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function sanitizeCustomer(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.password;
  return obj;
}

function handleMongooseError(res, error, fallbackMessage) {
  if (error?.code === 11000) {
    const duplicateField = Object.keys(error.keyPattern || error.keyValue || {})[0];
    const message =
      duplicateField === "email"
        ? "A customer or account with this email already exists"
        : duplicateField === "applicationNumber"
        ? "A customer or account with this application number already exists"
        : "Duplicate customer record already exists";
    return res.status(409).json({
      success: false,
      message,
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
      applicationNumber,
      fullName,
      nameWithInitials,
      permanentAddress,
      religion,
      nationality,
      dateOfBirth,
      occupation,
      gsDivision,
      divisionalSecretariat,
      email,
      password,
      phoneNumbers,
      identification,
      bankDetails,
      maritalStatus,
      spouseDetails,
      children,
      parentsDetails,
      unmarriedSiblings,
      declarationAccepted,
    } = req.body || {};

    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof nameWithInitials !== "string" ||
      !nameWithInitials.trim() ||
      typeof permanentAddress !== "string" ||
      !permanentAddress.trim() ||
      !dateOfBirth ||
      typeof maritalStatus !== "string" ||
      !maritalStatus.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    const parsedDateOfBirth = parseValidDate(dateOfBirth);
    if (!parsedDateOfBirth) {
      return res.status(400).json({
        success: false,
        message: "Invalid date of birth",
      });
    }

    const normalizedMaritalStatus = maritalStatus.trim();
    if (!MARITAL_STATUSES.includes(normalizedMaritalStatus)) {
      return res.status(400).json({
        success: false,
        message: "Marital status must be Married or Single",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingEmailUser = await User.findOne({ email: normalizedEmail });
    if (existingEmailUser) {
      return res.status(409).json({
        success: false,
        message: "A customer or account with this email already exists",
      });
    }

    const normalizedIdNumber =
      typeof identification?.idNumber === "string"
        ? identification.idNumber.trim()
        : "";

    if (normalizedIdNumber) {
      const existingIdUser = await User.findOne({
        "identification.idNumber": normalizedIdNumber,
      });
      if (existingIdUser) {
        return res.status(409).json({
          success: false,
          message: "A customer or account with this NIC / ID number already exists",
        });
      }
    }

    let parsedIssuedDate;
    if (
      identification?.issuedDate !== undefined &&
      identification?.issuedDate !== null &&
      identification?.issuedDate !== ""
    ) {
      parsedIssuedDate = parseValidDate(identification.issuedDate);
      if (!parsedIssuedDate) {
        return res.status(400).json({
          success: false,
          message: "Invalid identification issued date",
        });
      }
    }

    if (bankDetails !== undefined && !Array.isArray(bankDetails)) {
      return res.status(400).json({
        success: false,
        message: "bankDetails must be an array",
      });
    }

    if (children !== undefined && !Array.isArray(children)) {
      return res.status(400).json({
        success: false,
        message: "children must be an array",
      });
    }

    if (unmarriedSiblings !== undefined && !Array.isArray(unmarriedSiblings)) {
      return res.status(400).json({
        success: false,
        message: "unmarriedSiblings must be an array",
      });
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const customerPayload = {
      fullName: fullName.trim(),
      nameWithInitials: nameWithInitials.trim(),
      permanentAddress: permanentAddress.trim(),
      religion: typeof religion === "string" ? religion.trim() : undefined,
      nationality: typeof nationality === "string" ? nationality.trim() : undefined,
      dateOfBirth: parsedDateOfBirth,
      occupation: typeof occupation === "string" ? occupation.trim() : undefined,
      gsDivision: typeof gsDivision === "string" ? gsDivision.trim() : undefined,
      divisionalSecretariat:
        typeof divisionalSecretariat === "string"
          ? divisionalSecretariat.trim()
          : undefined,
      role: "user",
      isDeleted: false,
      password: hashedPassword,
      email: normalizedEmail,
      phoneNumbers: phoneNumbers
        ? {
            personal:
              typeof phoneNumbers.personal === "string"
                ? phoneNumbers.personal.trim()
                : undefined,
            duties:
              typeof phoneNumbers.duties === "string"
                ? phoneNumbers.duties.trim()
                : undefined,
            whatsapp:
              typeof phoneNumbers.whatsapp === "string"
                ? phoneNumbers.whatsapp.trim()
                : undefined,
          }
        : undefined,
      identification:
        normalizedIdNumber || parsedIssuedDate
          ? {
              idNumber: normalizedIdNumber || undefined,
              issuedDate: parsedIssuedDate,
            }
          : undefined,
      bankDetails: bankDetails || [],
      maritalStatus: normalizedMaritalStatus,
      spouseDetails:
        normalizedMaritalStatus === "Married" ? spouseDetails : undefined,
      children: children || [],
      parentsDetails: parentsDetails
        ? {
            fatherName:
              typeof parentsDetails.fatherName === "string"
                ? parentsDetails.fatherName.trim()
                : undefined,
            motherName:
              typeof parentsDetails.motherName === "string"
                ? parentsDetails.motherName.trim()
                : undefined,
          }
        : undefined,
      unmarriedSiblings: unmarriedSiblings || [],
      declarationAccepted: declarationAccepted === true,
    };

    if (typeof applicationNumber === "string" && applicationNumber.trim()) {
      customerPayload.applicationNumber = applicationNumber.trim();
    }

    const customer = await User.create(customerPayload);

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: sanitizeCustomer(customer),
    });
  } catch (error) {
    console.error("Create Customer Error:", error);
    return handleMongooseError(res, error, "Error creating customer");
  }
}

// GET /api/customers
export async function getCustomers(req, res) {
  try {
    const { search } = req.query;

    const filter = {
      role: "user",
      isDeleted: false,
    };

    if (typeof search === "string" && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [
        { fullName: safeRegex },
        { nameWithInitials: safeRegex },
        { email: safeRegex },
        { "identification.idNumber": safeRegex },
        { "phoneNumbers.personal": safeRegex },
      ];
    }

    const customers = await User.find(filter)
      .select("-password")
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

    const customer = await User.findOne({
      _id: id,
      role: "user",
      isDeleted: false,
    }).select("-password");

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
      applicationNumber,
      fullName,
      nameWithInitials,
      permanentAddress,
      religion,
      nationality,
      dateOfBirth,
      occupation,
      gsDivision,
      divisionalSecretariat,
      email,
      phoneNumbers,
      identification,
      bankDetails,
      maritalStatus,
      spouseDetails,
      children,
      parentsDetails,
      unmarriedSiblings,
      declarationAccepted,
    } = req.body || {};

    const updates = {};

    for (const [field, value] of [
      ["fullName", fullName],
      ["nameWithInitials", nameWithInitials],
      ["permanentAddress", permanentAddress],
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

    for (const [field, value] of [
      ["religion", religion],
      ["nationality", nationality],
      ["occupation", occupation],
      ["gsDivision", gsDivision],
      ["divisionalSecretariat", divisionalSecretariat],
    ]) {
      if (value !== undefined) {
        if (typeof value !== "string") {
          return res.status(400).json({
            success: false,
            message: `Invalid ${field}`,
          });
        }
        updates[field] = value.trim();
      }
    }

    if (applicationNumber !== undefined) {
      if (typeof applicationNumber !== "string" || !applicationNumber.trim()) {
        return res.status(400).json({
          success: false,
          message: "applicationNumber cannot be empty",
        });
      }
      updates.applicationNumber = applicationNumber.trim();
    }

    if (dateOfBirth !== undefined) {
      const parsedDob = parseValidDate(dateOfBirth);
      if (!parsedDob) {
        return res.status(400).json({
          success: false,
          message: "Invalid date of birth",
        });
      }
      updates.dateOfBirth = parsedDob;
    }

    if (maritalStatus !== undefined) {
      if (
        typeof maritalStatus !== "string" ||
        !MARITAL_STATUSES.includes(maritalStatus.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Marital status must be Married or Single",
        });
      }
      updates.maritalStatus = maritalStatus.trim();
    }

    if (email !== undefined) {
      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: "Email cannot be empty",
        });
      }
      const normalizedEmail = email.trim().toLowerCase();
      const existingEmailUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: id },
      });
      if (existingEmailUser) {
        return res.status(409).json({
          success: false,
          message: "A customer or account with this email already exists",
        });
      }
      updates.email = normalizedEmail;
    }

    if (phoneNumbers !== undefined) {
      if (
        phoneNumbers === null ||
        typeof phoneNumbers !== "object" ||
        Array.isArray(phoneNumbers)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid phoneNumbers format",
        });
      }
      for (const subField of ["personal", "duties", "whatsapp"]) {
        if (phoneNumbers[subField] !== undefined) {
          if (typeof phoneNumbers[subField] !== "string") {
            return res.status(400).json({
              success: false,
              message: `Invalid phoneNumbers.${subField}`,
            });
          }
          updates[`phoneNumbers.${subField}`] = phoneNumbers[subField].trim();
        }
      }
    }

    if (identification !== undefined) {
      if (
        identification === null ||
        typeof identification !== "object" ||
        Array.isArray(identification)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid identification format",
        });
      }
      if (identification.idNumber !== undefined) {
        if (typeof identification.idNumber !== "string") {
          return res.status(400).json({
            success: false,
            message: "Invalid identification.idNumber",
          });
        }
        const trimmedNic = identification.idNumber.trim();
        if (trimmedNic) {
          const existingIdUser = await User.findOne({
            "identification.idNumber": trimmedNic,
            _id: { $ne: id },
          });
          if (existingIdUser) {
            return res.status(409).json({
              success: false,
              message:
                "A customer or account with this NIC / ID number already exists",
            });
          }
        }
        updates["identification.idNumber"] = trimmedNic;
      }
      if (identification.issuedDate !== undefined) {
        if (
          identification.issuedDate === null ||
          identification.issuedDate === ""
        ) {
          updates["identification.issuedDate"] = null;
        } else {
          const parsedIssued = parseValidDate(identification.issuedDate);
          if (!parsedIssued) {
            return res.status(400).json({
              success: false,
              message: "Invalid identification issued date",
            });
          }
          updates["identification.issuedDate"] = parsedIssued;
        }
      }
    }

    if (bankDetails !== undefined) {
      if (!Array.isArray(bankDetails)) {
        return res.status(400).json({
          success: false,
          message: "bankDetails must be an array",
        });
      }
      updates.bankDetails = bankDetails;
    }

    if (spouseDetails !== undefined) {
      if (
        spouseDetails !== null &&
        (typeof spouseDetails !== "object" || Array.isArray(spouseDetails))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid spouseDetails format",
        });
      }
      updates.spouseDetails = spouseDetails;
    }

    if (children !== undefined) {
      if (!Array.isArray(children)) {
        return res.status(400).json({
          success: false,
          message: "children must be an array",
        });
      }
      updates.children = children;
    }

    if (parentsDetails !== undefined) {
      if (
        parentsDetails === null ||
        typeof parentsDetails !== "object" ||
        Array.isArray(parentsDetails)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid parentsDetails format",
        });
      }
      for (const subField of ["fatherName", "motherName"]) {
        if (parentsDetails[subField] !== undefined) {
          if (typeof parentsDetails[subField] !== "string") {
            return res.status(400).json({
              success: false,
              message: `Invalid parentsDetails.${subField}`,
            });
          }
          updates[`parentsDetails.${subField}`] =
            parentsDetails[subField].trim();
        }
      }
    }

    if (unmarriedSiblings !== undefined) {
      if (!Array.isArray(unmarriedSiblings)) {
        return res.status(400).json({
          success: false,
          message: "unmarriedSiblings must be an array",
        });
      }
      updates.unmarriedSiblings = unmarriedSiblings;
    }

    if (declarationAccepted !== undefined) {
      if (typeof declarationAccepted !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "declarationAccepted must be a boolean",
        });
      }
      updates.declarationAccepted = declarationAccepted;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const customer = await User.findOneAndUpdate(
      { _id: id, role: "user", isDeleted: false },
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    ).select("-password");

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

    const customer = await User.findOneAndUpdate(
      { _id: id, role: "user", isDeleted: false },
      { $set: { isDeleted: true } },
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
