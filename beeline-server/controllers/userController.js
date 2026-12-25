
import User from "../models/user.js"

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();
//Admin check function
export function isAdmin(req, res) {
    if(req.user == null){
        return false
    }
    if(req.user.role != "admin"){
        return false
    }
    return true
}
// REGISTER NEW USER
export async function createUser(req, res) {
  try {
    // 1. GET DATA FROM FRONTEND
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
      role,
      password,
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
    } = req.body;

    // 2. CHECK REQUIRED FIELDS
    if (
      !applicationNumber ||
      !fullName ||
      !nameWithInitials ||
      !permanentAddress ||
      !dateOfBirth ||
      !maritalStatus ||
      !password ||
      !phoneNumbers ||
      !email
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    // 3. CHECK PASSWORD
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

// 4. CHECK ROLE AUTHORIZATION
const allowedRoles = ["user", "admin", "staff", "shareholder"];

const requesterRole = req.user?.role;
const isAdminUser = requesterRole === "admin";
const isStaffUser = requesterRole === "staff";

// Check whether the requested role is valid
if (role && !allowedRoles.includes(role)) {
  return res.status(400).json({
    success: false,
    message: "Invalid user role",
  });
}

// Only Admin and Staff can create accounts with assigned roles.
// Public users can only register as User.
if (role && role !== "user" && !isAdminUser) {
  return res.status(403).json({
    success: false,
    message: "You are not authorized to create this account type",
  });
}

// Staff can only create User accounts.
// Admin can create User, Admin, Staff, and Shareholder accounts.
if (isStaffUser && role && role !== "user") {
  return res.status(403).json({
    success: false,
    message: "Staff members can only create User accounts",
  });
}

// Assign the role
const assignedRole = (isAdminUser || isStaffUser)
  ? (role || "user")
  : "user";

  const normalizedEmail = email.trim().toLowerCase();
    // 5. CHECK EMAIL ALREADY EXISTS
   const existingUser = await User.findOne({
  email: normalizedEmail
});

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // 6. HASH PASSWORD
    const hashedPassword = bcrypt.hashSync(req.body.password, 12);

    // 7. CREATE NEW USER
    const user = new User({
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

      role: assignedRole,
      password: hashedPassword,
      email: normalizedEmail,


      phoneNumbers: {
        personal: phoneNumbers?.personal,
        duties: phoneNumbers?.duties,
        whatsapp: phoneNumbers?.whatsapp
      },

      identification: {
        idNumber: identification?.idNumber,
        issuedDate: identification?.issuedDate,
      },

      bankDetails: bankDetails || [],

      maritalStatus,
      spouseDetails:
        maritalStatus === "Married" ? spouseDetails : undefined,

      children: children || [],

      parentsDetails: {
        fatherName: parentsDetails?.fatherName,
        motherName: parentsDetails?.motherName,
      },

      unmarriedSiblings: unmarriedSiblings || [],

      declarationAccepted: declarationAccepted === true,


    });

    // 8. SAVE USER TO DATABASE
    await user.save();

    // 9. SEND SUCCESS RESPONSE
    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        fullName: user.fullName,
        email: user.phoneNumbers.email,
        role: user.role, 
      },
    });

  } catch (error) {
    console.error("User Registration Error:", error);

    // 10. HANDLE DUPLICATE KEY ERROR
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This application number or account already exists",
      });
    }

    // 11. HANDLE VALIDATION ERRORS
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "User validation failed",
        errors: Object.values(error.errors).map(
          (err) => err.message
        ),
      });
    }

    return res.status(500).json({
      success: false,
      message: "Error creating user account",
    });
  }
}
// Register Shareholder
export async function createShareholder(req, res) {
  try {
    // 1. Check logged-in user
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please login first."
      });
    }

    // 2. Get data from request body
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
      capitalValue,
      password,
      role
    } = req.body;

    // 3. Validate selected account type
    if (!["admin", "shareholder"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account type. Select Admin or Shareholder."
      });
    }

    // 4. Check permissions based on selected account type

    // Only Admin can create Admin accounts
    if (role === "admin" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only Admin users can create Admin accounts."
      });
    }

    // Admin and Staff can create Shareholder accounts
    if (
      role === "shareholder" &&
      !["admin", "staff"].includes(req.user.role)
    ) {
      return res.status(403).json({
        success: false,
        message: "Only Admin and Staff users can create Shareholder accounts."
      });
    }

    // 5. Validate required fields
    if (
      !fullName ||
      !nameWithInitials ||
      !permanentAddress ||
      !dateOfBirth ||
      !maritalStatus ||
      !password ||
      !phoneNumbers ||
      !email
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields."
      });
    }

    // 6. Validate password
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    // 7. Validate capital value only for Shareholder
    let parsedCapitalValue;

    if (role === "shareholder") {
      parsedCapitalValue = Number(capitalValue);

      if (
        capitalValue === undefined ||
        capitalValue === null ||
        capitalValue === "" ||
        !Number.isFinite(parsedCapitalValue) ||
        parsedCapitalValue <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid capital value greater than zero."
        });
      }
    }

    // 8. Normalize email
      const normalizedEmail = email.trim().toLowerCase();
    // 9. Check duplicate email
        const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email address is already registered."
      });
    }

    // 10. Hash password
    const hashedPassword = bcrypt.hashSync(password, 12);

    // 11. Create account
    const newAccount = new User({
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

      role: role,

      ...(role === "shareholder" && {
        capitalValue: parsedCapitalValue
      }),

      password: hashedPassword,
      email: normalizedEmail,


        phoneNumbers: {
        personal: phoneNumbers?.personal,
        duties: phoneNumbers?.duties,
        whatsapp: phoneNumbers?.whatsapp
      },

      identification,
      bankDetails,

      maritalStatus,

      spouseDetails:
        maritalStatus === "Married" ? spouseDetails : undefined,

      children,
      parentsDetails,
      unmarriedSiblings,

      declarationAccepted: declarationAccepted || false
    });

    // 12. Save account
    await newAccount.save();

    // 13. Success response
    return res.status(201).json({
      success: true,
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully!`,
      account: {
        idNumber: newAccount.identification.idNumber,
        fullName: newAccount.fullName,
        email: newAccount.email,
        role: newAccount.role,
        ...(role === "shareholder" && {
          capitalValue: newAccount.capitalValue
        })
      }
    });

  } catch (error) {
    console.error("Account Creation Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Application number or email already exists."
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Validation error.",
        errors: Object.values(error.errors).map(
          item => item.message
        )
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while creating account.",
      error: error.message
    });
  }
}

// LOGIN USER
export async function loginUser(req, res) {
  try {
    const email = typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
    const { password } = req.body;

    if (!email || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email }).select("+password");
    const isPasswordCorrect = user
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user._id.toString(),
        email: user.email,
        role: user.role,
      },
      process.env.JWT_KEY,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        idNumber: user.identification.idNumber,
        fullName: user.fullName,
        nameWithInitials: user.nameWithInitials,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred during login",
    });
  }
}
// GET ALL INVESTORS

export async function getAllInvestors(req, res) {
  try {
    const data = await User.find({
      isDeleted: { $ne: true },
      //role: "user"
    });

    return res.status(200).json({
      success: true,
      count: data.length,
      users: data
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error fetching users",
      error: error.message
    });
  }
}

// GET SINGLE INVESTOR BY ID
export async function getUserById(req, res) {
    try {
        const { nic } = req.params;

        // Validate NIC
        if (!nic) {
            return res.status(400).json({
                success: false,
                message: "NIC number is required."
            });
        }

        // Find user using NIC number
        const user = await User.findOne({
            "identification.idNumber": nic.trim(),
            isDeleted: { $ne: true },
        }).select("-password");

        // Check user exists
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "User retrieved successfully.",
            user
        });

    } catch (error) {
        console.error("Get user error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve user.",
            error: error.message
        });
    }
}

export async function getAllShareholders(req, res) {
  if (!isAdmin(req, res)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to view shareholders",
    });
    return;
  }
  try {
    const shareholders = await User.find({
      role: "shareholder",
      isDeleted: { $ne: true },
    });
    const count = shareholders.length;

    res.status(200).json({
      success: true,
      message: "Shareholders fetched successfully",
      count,
      shareholders,
     
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching shareholders",
      error: error.message,
    });
  }
}


export async function getShareholderById(req, res) {

    if (!isAdmin(req, res)) {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to view shareholder details",
        });
    }

    try {
        const { idNumber } = req.params;

        const shareholder = await User.findOne({
            "identification.idNumber": idNumber,
            role: "shareholder"
        }).select("-password");

        if (!shareholder) {
            return res.status(404).json({
                success: false,
                message: "Shareholder not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Shareholder details fetched successfully",
            shareholder,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error fetching shareholder details",
            error: error.message,
        });
    }
}



export async function updateShareholder(req, res) {

  if (!isAdmin(req, res)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to update shareholder details"
    });
  }

  try {
    const { idNumber } = req.params;

    const {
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
      capitalValue
    } = req.body;

    const updateData = {
      fullName,
      nameWithInitials,
      permanentAddress,
      religion,
      nationality,
      dateOfBirth,
      occupation,
      gsDivision,
      divisionalSecretariat,
      email: email?.trim().toLowerCase(),
      phoneNumbers,
      identification,
      bankDetails,
      maritalStatus,
      spouseDetails,
      children,
      parentsDetails,
      unmarriedSiblings,
      declarationAccepted,
      capitalValue
    };

    // Remove undefined fields so existing values remain unchanged
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    const shareholder = await User.findOneAndUpdate(
      {
        "identification.idNumber": idNumber,
        role: "shareholder",
        isDeleted: false
      },
      {
        $set: updateData
      },
      {
         returnDocument: "after",
         runValidators: true
      }
    );

    if (!shareholder) {
      return res.status(404).json({
        success: false,
        message: "Shareholder not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Shareholder updated successfully",
      shareholder
    });

  } catch (error) {
    console.error("Update Shareholder Error:", error);

    return res.status(500).json({
      success: false,
      message: "Error updating shareholder",
      error: error.message
    });
  }
}



export async function deleteUser(req, res) {
  try {
    // 1. Check admin authorization
    if (!isAdmin(req, res)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete users",
      });
    }

    // 2. Find user using NIC number
    const idNumber = req.params.idNumber?.trim();
    if (!idNumber) {
      return res.status(400).json({
        success: false,
        message: "NIC number is required",
      });
    }

    const user = await User.findOne({
      "identification.idNumber": idNumber,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // 3. Toggle soft-delete status
    user.isDeleted = !user.isDeleted;

    // 4. Save updated user
    await user.save();

    // 5. Send response
    return res.status(200).json({
      success: true,
      message: user.isDeleted
        ? "User soft deleted successfully"
        : "User restored successfully",
      isDeleted: user.isDeleted,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error updating user status",
      error: error.message,
    });
  }
}




