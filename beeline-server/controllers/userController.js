
import User from "../models/user.js"

// REGISTER NEW INVESTOR
export const registerInvestor = async (req, res) => {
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
      phoneNumbers,
      identification,
      bankDetails,
      maritalStatus,
      spouseDetails,
      children,
      parentsDetails,
      unmarriedSiblings,
      declarationAccepted,
      signature,
    } = req.body;

    // Check required fields
    if (
      !fullName ||
      !nameWithInitials ||
      !permanentAddress ||
      !dateOfBirth ||
      !maritalStatus
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    // Check marital status
    if (!["Married", "Single"].includes(maritalStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid marital status.",
      });
    }

    // Create new investor
    const newInvestor = new User({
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
      phoneNumbers,
      identification,
      bankDetails,
      maritalStatus,

      // Save spouse details only if married
      spouseDetails:
        maritalStatus === "Married"
          ? spouseDetails
          : undefined,

      children,
      parentsDetails,
      unmarriedSiblings,
      declarationAccepted,
      signature,
    });

    // Save investor in MongoDB
    const savedInvestor = await newInvestor.save();

    return res.status(201).json({
      success: true,
      message: "Investor application submitted successfully.",
      
    });

  } catch (error) {
    console.error("Investor Registration Error:", error);

    // Handle duplicate application number
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Application number already exists.",
      });
    }

    // Handle validation errors
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while registering investor.",
    });
  }
};

// GET ALL INVESTORS
export const getAllInvestors = async (req, res) => {
  try {
    const investors = await User.find()
      .select("-identification.idNumber -bankDetails.accountNumber")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: investors.length,
      investors,
    });

  } catch (error) {
    console.error("Get Investors Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve investors.",
    });
  }
};

// GET SINGLE INVESTOR BY ID
export const getInvestorById = async (req, res) => {
  try {
    const investor = await User.findById(req.params.id)
      .select("-identification.idNumber -bankDetails.accountNumber");

    if (!investor) {
      return res.status(404).json({
        success: false,
        message: "Investor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      investor,
    });

  } catch (error) {
    console.error("Get Investor Error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid investor ID.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve investor.",
    });
  }
};
