
import mongoose from "mongoose";

// BANK DETAILS SUB-SCHEMA
const bankDetailsSchema = new mongoose.Schema(
  {
    bankName: {
      type: String,
      trim: true,
    },
    branch: {
      type: String,
      trim: true,
    },
    accountNumber: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

// SPOUSE DETAILS SUB-SCHEMA
const spouseDetailsSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    occupation: {
      type: String,
      trim: true,
    },
    idNumber: {
      type: String,
      trim: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
    },
    whatsappNumber: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

// CHILDREN DETAILS SUB-SCHEMA
const childrenSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
    },
    maritalStatus: {
      type: String,
      enum: ["Married", "Single"],
    },
  },
  { _id: false }
);

// UNMARRIED SIBLINGS SUB-SCHEMA
const siblingsSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ["Male", "Female"],
    },
  },
  { _id: false }
);

// MAIN USER & SHAREHOLDER SCHEMA
const userSchema = new mongoose.Schema(
  {
    // APPLICATION NUMBER
    applicationNumber: {
      type: String,
      trim: true,
    },

    // 01. PERSONAL INFORMATION
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    nameWithInitials: {
      type: String,
      required: true,
      trim: true,
    },

    permanentAddress: {
      type: String,
      required: true,
      trim: true,
    },

    religion: {
      type: String,
      trim: true,
    },

    nationality: {
      type: String,
      trim: true,
    },

    dateOfBirth: {
      type: Date,
      required: true,
    },

    // 02. OCCUPATION & RESIDENTIAL INFORMATION
    occupation: {
      type: String,
      trim: true,
    },

    gsDivision: {
      type: String,
      trim: true,
    },

    divisionalSecretariat: {
      type: String,
      trim: true,
    },

    // 03. USER ROLE
    role: {
      type: String,
      required: true,
      enum: ["User", "Admin", "Staff", "Shareholder"],
      default: "User",
    },

    // 04. SHAREHOLDER CAPITAL VALUE
    capitalValue: {
      type: Number,
      required: function () {
        return this.role === "Shareholder";
      },
      min: [0, "Capital value cannot be negative"],
      default: undefined,
    },

    // 05. PASSWORD
    password: {
      type: String,
      select: false,
    },

    // 06. PHONE NUMBERS & CONTACT INFORMATION
    phoneNumbers: {
      personal: {
        type: String,
        trim: true,
      },

      duties: {
        type: String,
        trim: true,
      },

      whatsapp: {
        type: String,
        trim: true,
      },

      email: {
        type: String,
        trim: true,
        lowercase: true,
      },
    },

    // 07. IDENTIFICATION DETAILS
    identification: {
      idNumber: {
        type: String,
        trim: true,
      },

      issuedDate: {
        type: Date,
      },
    },

    // 08. BANK DETAILS
    bankDetails: {
      type: [bankDetailsSchema],
      default: [],
    },

    // 09. MARITAL STATUS
    maritalStatus: {
      type: String,
      enum: ["Married", "Single"],
      required: true,
    },

    // 10. SPOUSE DETAILS
    spouseDetails: {
      type: spouseDetailsSchema,
      default: undefined,
    },

    // 11. CHILDREN DETAILS
    children: {
      type: [childrenSchema],
      default: [],
    },

    // 12. PARENTS DETAILS
    parentsDetails: {
      fatherName: {
        type: String,
        trim: true,
      },

      motherName: {
        type: String,
        trim: true,
      },
    },

    // 13. UNMARRIED SIBLINGS DETAILS
    unmarriedSiblings: {
      type: [siblingsSchema],
      default: [],
    },

    // 14. DECLARATION
    declarationAccepted: {
      type: Boolean,
      default: false,
    },

    // 15. SOFT DELETE
    isDeleted: {
      type: Boolean,
      default: false,
    },

    // 16. APPLICATION STATUS
    applicationStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },

    // 17. APPLICATION SUBMISSION DATE
    submittedDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// AUTOMATIC AGE CALCULATION
userSchema.virtual("age").get(function () {
  if (!this.dateOfBirth) return null;

  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);

  let age = today.getFullYear() - birthDate.getFullYear();

  const monthDifference =
    today.getMonth() - birthDate.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 &&
      today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age;
});

// APPLICATION NUMBER UNIQUE INDEX
userSchema.index(
  { applicationNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      applicationNumber: { $type: "string" },
    },
  }
);

// INCLUDE VIRTUALS IN JSON RESPONSE
userSchema.set("toJSON", {
  virtuals: true,
});

userSchema.set("toObject", {
  virtuals: true,
});

// EXPORT USER MODEL
const User = mongoose.model("User", userSchema);

export default User;
