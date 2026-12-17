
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
    const hashedPassword = bcrypt.hashSync(req.body.password, 12);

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
// Register Shareholder
export async function createShareholder(req, res) {
  try {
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
      capitalValue, // Additional shareholder field
    } = req.body;

    // 2. CHECK REQUIRED FIELDS
    if (
      !fullName ||
      !nameWithInitials ||
      !permanentAddress ||
      !dateOfBirth ||
      !maritalStatus ||
      !password ||
      !phoneNumbers?.email ||
      capitalValue === undefined ||
      capitalValue === null ||
      capitalValue === ""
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

    // 4. VALIDATE CAPITAL VALUE
    const parsedCapitalValue = Number(capitalValue);

    if (
      !Number.isFinite(parsedCapitalValue) ||
      parsedCapitalValue <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Capital value must be a valid positive number",
      });
    }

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
    const hashedPassword = bcrypt.hashSync(req.body.password, 12);

    // 7. CREATE SHAREHOLDER
    const shareholder = new User({
      fullName,
      nameWithInitials,
      permanentAddress,
      religion,
      nationality,
      dateOfBirth,
      occupation,
      gsDivision,
      divisionalSecretariat,

      // Automatically assign Shareholder role
      role: "Shareholder",

      password: hashedPassword,

      phoneNumbers: {
        personal: phoneNumbers?.personal,
        duties: phoneNumbers?.duties,
        whatsapp: phoneNumbers?.whatsapp,
        email: phoneNumbers?.email.trim().toLowerCase(),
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

      // Additional Shareholder Field
      capitalValue: parsedCapitalValue,

      // Application status and submitted date
      // are assigned by schema defaults.
    });

    // 8. SAVE TO DATABASE
    shareholder.save().then(
        ()=>{
            res.json({message: "Shareholder created successfully"})
        }
    ).catch(
        (err)=>{
            res.json({message: "Error creating Shareholder", error: err})
        }
    )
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
        message: "Shareholder validation failed",
        errors: Object.values(error.errors).map(
          (err) => err.message
        ),
      });
    }

    return res.status(500).json({
      success: false,
      message: "Error registering shareholder",
    });
  } catch (error) {
    console.error("Shareholder Registration Error:", error);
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
        res.json(data)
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

export async function approveUser(req, res) {
  if (!isAdmin(req, res)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to approve users",
    });
    return;
  }
  try {
    await User.updateOne(
      { _id: req.params.id },
      { $set: { applicationStatus: "Approved" } }
    );
    res.status(200).json({
      success: true,
      message: "User approved successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error approving user",
      error: error.message,
    });
  }
    
}

export async function rejectUser(req, res) {
  if (!isAdmin(req, res)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to reject users",
    });
    return;
  }
  try {
    await User.updateOne(
      { _id: req.params.id },
      { $set: { applicationStatus: "Rejected" } }
    );
    res.status(200).json({
      success: true,
      message: "User rejected successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error rejecting user",
      error: error.message,
    });
  }
}

export async function getPendingUsers(req, res) {
  if (!isAdmin(req, res)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to view pending users",
    });
    return;
  }
  try {
    const pendingUsers = await User.find({ applicationStatus: "Pending" });

    res.json(pendingUsers);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching pending users",
      error: error.message,
    });
  }
}

export async function getApprovedUsers(req, res) {
  if (!isAdmin(req, res)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to view approved users",
    });
    return;
  }
  try {
    const approvedUsers = await User.find({ applicationStatus: "Approved" });

    res.json(approvedUsers);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching approved users",
      error: error.message,
    });
  }
}

export async function getRejectedUsers(req, res) {
  if (!isAdmin(req, res)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to view rejected users",
    });
    return;
  }
  try {
    const rejectedUsers = await User.find({ applicationStatus: "Rejected" });

    res.status(200).json({
      success: true,
      message: "Rejected users fetched successfully",
      rejectedUsers,
      
    })
  } catch (error) {
    res.status(500).json({
      message: "Error fetching rejected users",
      error: error.message,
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
    const shareholders = await User.find({ role: "Shareholder" });

    res.status(200).json({
      success: true,
      message: "Shareholders fetched successfully",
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
        const { id } = req.params;

        const shareholder = await User.findOne({
            _id: id,
            role: "Shareholder"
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
            message: "You are not authorized to update shareholder details",
        });
        return;
    }

        const { id } = req.params.id;
        const updateData = req.body;

        try {
          const result = await shareholder.updateOne({ _id: id }, { $set: updateData });
          if(result.matchedCount === 0){
            return res.status(404).json({
                success: false,
                message: "Shareholder not found"})
                return
          }
          res.json({
            message: "Shareholder updated successfully",
          })
        } catch (error) {
          res.status(500).json({
            message: "Error updating shareholder",
            error: error.message,
          });
        }
      }

export async function deleteShareholder(req, res) {
    if (!isAdmin(req, res)) {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to delete shareholder details",
        });
        return;
    }
    try {
      const result = await User.deleteOne({ _id: req.params.id, role: "Shareholder" });
      if(result.deletedCount === 0){
        return res.status(404).json({
            success: false,
            message: "Shareholder not found"})
            return
      }
      res.json({
        message: "Shareholder deleted successfully",
      })
    } catch (error) {
      res.status(500).json({
        message: "Error deleting shareholder",
        error: error.message,
      });
    }
  }



