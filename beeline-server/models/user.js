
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
    // 01. APPLICATION NUMBER
    applicationNumber: {
      type: String,
      trim: true,
    },

    // 02. PERSONAL INFORMATION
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

    // 03. OCCUPATION & RESIDENTIAL INFORMATION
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

    // 04. USER ROLE
    role: {
      type: String,
      required: true,
      enum: ["user", "admin", "staff", "shareholder"],
      default: "user",
    },

    // 05. SHAREHOLDER CAPITAL VALUE
    capitalValue: {
      type: Number,
      required: function () {
        return this.role === "shareholder";
      },
      min: [0, "Capital value cannot be negative"],
      default: undefined,
    },

    // 06. PASSWORD
    password: {
      type: String,
      required: true,
      select: false,
    },

    // 07. EMAIL ADDRESS (SEPARATE FIELD)
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    // 08. PHONE NUMBERS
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
    },

    // 09. IDENTIFICATION DETAILS
    identification: {
      idNumber: {
        type: String,
        trim: true,
      },

      issuedDate: {
        type: Date,
      },
    },

    // 10. BANK DETAILS
    bankDetails: {
      type: [bankDetailsSchema],
      default: [],
    },

    // 11. MARITAL STATUS
    maritalStatus: {
      type: String,
      enum: ["Married", "Single"],
      required: true,
    },

    // 12. SPOUSE DETAILS
    spouseDetails: {
      type: spouseDetailsSchema,
      default: undefined,
    },

    // 13. CHILDREN DETAILS
    children: {
      type: [childrenSchema],
      default: [],
    },

    // 14. PARENTS DETAILS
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

    // 15. UNMARRIED SIBLINGS DETAILS
    unmarriedSiblings: {
      type: [siblingsSchema],
      default: [],
    },

    // 16. DECLARATION
    declarationAccepted: {
      type: Boolean,
      default: false,
    },

    // 17. SOFT DELETE
    isDeleted: {
      type: Boolean,
      required: true,
      default: false,
    },

    // 18. APPLICATION SUBMISSION DATE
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

// EMAIL UNIQUE INDEX
userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      email: { $type: "string" },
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
