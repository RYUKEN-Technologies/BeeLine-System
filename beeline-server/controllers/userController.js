
import User from "../models/user.js"

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

// REGISTER NEW USER
export async function createUser(req, res) {
  try {
    // 1. GET DATA FROM FRONTEND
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
      role,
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
    } = req.body;

    // 2. CHECK REQUIRED FIELDS
    if (
      !fullName ||
      !nameWithInitials ||
      !permanentAddress ||
      !dateOfBirth ||
      !maritalStatus ||
      !password ||
      !phoneNumbers?.email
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
    const allowedRoles = ["User", "Admin", "Staff", "Shareholder"];

    const isAdminUser = req.user?.role === "Admin";

    // Public registration can only create User accounts.
    // Only an authenticated Admin can assign other roles.
    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role",
      });
    }

    if (role && role !== "User" && !isAdminUser) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to create this account type",
      });
    }

    const assignedRole = isAdminUser ? (role || "User") : "User";

    // 5. CHECK EMAIL ALREADY EXISTS
    const existingUser = await User.findOne({
      "phoneNumbers.email": phoneNumbers.email.trim().toLowerCase(),
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // 6. HASH PASSWORD
    const hashedPassword = await bcrypt.hash(password, 12);

    // 7. CREATE NEW USER
    const user = new User({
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

      phoneNumbers: {
        personal: phoneNumbers?.personal,
        duties: phoneNumbers?.duties,
        whatsapp: phoneNumbers?.whatsapp,
        email: phoneNumbers?.email,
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

      // Application status and submitted date
      // are assigned by the schema defaults.
    });

    // 8. SAVE USER TO DATABASE
    await user.save();

    // 9. SEND SUCCESS RESPONSE
    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        fullName: user.fullName,
        nameWithInitials: user.nameWithInitials,
        email: user.phoneNumbers.email,
        role: user.role,
        applicationStatus: user.applicationStatus,
        submittedDate: user.submittedDate,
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
      message: "Error creating user",
    });
  }
}
// LOGIN USER
export async function loginUser(req, res) {
  try {
    // 1. GET EMAIL AND PASSWORD
    const { email, password } = req.body;

    // 2. VALIDATE INPUTS
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // 3. FIND USER BY EMAIL
    // Explicitly retrieve password because select:false is configured.
    const user = await User.findOne({
      "phoneNumbers.email": email.trim().toLowerCase(),
    }).select("+password");

    // 4. CHECK USER EXISTS
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // 5. CHECK PASSWORD
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // 6. CHECK APPLICATION STATUS
    if (user.applicationStatus !== "Approved") {
      return res.status(403).json({
        success: false,
        message: "Your application has not been approved yet",
        applicationStatus: user.applicationStatus,
      });
    }

    // 7. GENERATE JWT TOKEN
    const token = jwt.sign(
      {
        id: user._id.toString(),
        email: user.phoneNumbers.email,
        role: user.role,
      },
      process.env.JWT_KEY,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      }
    );

    // 8. SEND SUCCESS RESPONSE
    return res.status(200).json({
      success: true,
      message: "Login successful",

      token,

      user: {
        id: user._id,
        fullName: user.fullName,
        nameWithInitials: user.nameWithInitials,
        email: user.phoneNumbers.email,
        role: user.role,
        applicationNumber: user.applicationNumber,
        applicationStatus: user.applicationStatus,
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
export function getAllInvestors(req, res) {
  User.find()
    .then(
      data => {
        res.jason(data)
      }
    )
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
            "identification.idNumber": nic.trim()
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
export function isAdmin(req, res) {
    if(req.user == null){
        return false
    }
    if(req.user.role != "admin"){
        return false
    }
    return true
    }