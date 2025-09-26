const Sequelize = require("sequelize");
const tblTenderParticipant = require("../models/tenderParticipants");
const tblTender = require("../models/tender");
const { throwError, Exc } = require("../validation/validation");
const crypto = require("crypto");
const {
  sendEmail,
  generatePasswordResetTemplate,
  generateOTPTemplate,
} = require("../utils/sendEmail"); // You'll need to implement this
const jwt = require("jsonwebtoken");
const { createTenderLogFunc } = require("./tenderLog");
// REGISTER PARTICIPANT
const registerParticipant = async (req, res) => {
  try {
    const {
      companyName,
      GSTnumber,
      PanNumber,
      emailId,
      password,
      confirmPassword,
      tenderId,
    } = req.body;

    // Validation checks
    if (password !== confirmPassword) {
      return res.status(400).json({
        custom: true,
        status: 400,
        message: "Passwords do not match.",
        data: null,
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        custom: true,
        status: 400,
        message: "Password must be at least 6 characters long.",
        data: null,
      });
    }

    // Check if tender exists
    const tender = await tblTender.findByPk(tenderId);
    if (!tender) {
      return res.status(404).json({
        custom: true,
        status: 404,
        message: "Tender not found.",
        data: null,
      });
    }

    // Check if company already registered for this tender using ANY identifier
    const existingRegistration = await tblTenderParticipant.findOne({
      where: {
        tenderId,
        [Sequelize.Op.or]: [
          { companyName },
          { GSTnumber },
          { PanNumber },
          { emailId },
        ],
      },
    });

    if (existingRegistration) {
      return res.status(200).json({
        custom: true,
        status: 200,
        message: "Company already registered for this tender.",
        data: {
          tenderFilePath: tender.tenderFilePath,
          tenderFileName: tender.tenderFileName,
          CorrigendumFileName: tender.CorrigendumFileName,
          CorrigendumFilePath: tender.CorrigendumFilePath,
        },
      });
    }

    const newParticipant = await tblTenderParticipant.create({
      companyName,
      GSTnumber,
      PanNumber,
      emailId,
      password,
      tenderId,
    });

    // Remove sensitive information from response
    const participantResponse = { ...newParticipant.toJSON() };
    delete participantResponse.password;
    delete participantResponse.resetPasswordToken;
    delete participantResponse.resetPasswordExpires;
    delete participantResponse.emailVerificationOTP;
    delete participantResponse.emailVerificationExpires;

    await createTenderLogFunc(
      newParticipant.emailId,
      "REGISTER",
      participantResponse.tenderId
    );

    return res.status(201).json({
      custom: true,
      status: 201,
      message: "Registration successful.",
      data: {
        tenderFilePath: tender.tenderFilePath,
        tenderFileName: tender.tenderFileName,
        CorrigendumFileName: tender.CorrigendumFileName,
        CorrigendumFilePath: tender.CorrigendumFilePath,
      },
    });
  } catch (error) {
    // console.error("Registration error:", error);

    // Handle unique constraint errors
    if (error.name === "SequelizeUniqueConstraintError") {
      // Find the tender details to return in the response
      const tender = await tblTender.findByPk(req.body.tenderId);

      return res.status(200).json({
        custom: true,
        status: 200,
        message: "Company with these details already exists in our system.",
        data: tender
          ? {
              tenderFilePath: tender.tenderFilePath,
              tenderFileName: tender.tenderFileName,
              CorrigendumFileName: tender.CorrigendumFileName,
              CorrigendumFilePath: tender.CorrigendumFilePath,
            }
          : null,
      });
    }

    return res.status(500).json({
      custom: true,
      status: 500,
      message: "Internal server error during registration.",
      data: null,
    });
  }
};

// VERIFY EMAIL WITH OTP
const verifyEmail = async (req, res) => {
  try {
    const { emailId, otp } = req.body;

    // Find participant by email
    const participant = await tblTenderParticipant.findOne({
      where: { emailId },
    });

    if (!participant) {
      return res.status(404).json({
        custom: true,
        status: 404,
        message: "Participant not found.",
        data: null,
      });
    }

    // Check if email is already verified
    if (participant.isEmailVerified) {
      return res.status(400).json({
        custom: true,
        status: 400,
        message: "Email is already verified.",
        data: null,
      });
    }

    // Check if OTP matches and is not expired
    if (
      !participant.emailVerificationOTP ||
      !participant.emailVerificationExpires
    ) {
      return res.status(400).json({
        custom: true,
        status: 400,
        message: "No verification request found. Please request a new OTP.",
        data: null,
      });
    }

    if (participant.emailVerificationOTP !== otp) {
      return res.status(400).json({
        custom: true,
        status: 400,
        message: "Invalid OTP.",
        data: null,
      });
    }

    if (Date.now() > participant.emailVerificationExpires) {
      return res.status(400).json({
        custom: true,
        status: 400,
        message: "OTP has expired. Please request a new one.",
        data: null,
      });
    }

    // Verify email
    participant.isEmailVerified = true;
    participant.emailVerificationOTP = null;
    participant.emailVerificationExpires = null;
    await participant.save();
    await createTenderLogFunc(
      participant.emailId,
      "VERIFY",
      participant.tenderId
    );

    return res.status(200).json({
      custom: true,
      status: 200,
      message: "Email verified successfully.",
      data: {
        emailId: participant.emailId,
        isEmailVerified: participant.isEmailVerified,
      },
    });
  } catch (error) {
    console.error("Email verification error:", error);
    return res.status(500).json({
      custom: true,
      status: 500,
      message: "Internal server error during email verification.",
      data: null,
    });
  }
};

// RESEND VERIFICATION OTP
const resendVerificationOTP = async (req, res) => {
  try {
    const { emailId } = req.body;

    // Find participant by email
    const participant = await tblTenderParticipant.findOne({
      where: { emailId },
    });

    if (!participant) {
      return res.status(404).json({
        custom: true,
        status: 404,
        message: "Participant not found.",
        data: null,
      });
    }

    // Check if email is already verified
    if (participant.isEmailVerified) {
      return res.status(400).json({
        custom: true,
        status: 400,
        message: "Email is already verified.",
        data: null,
      });
    }

    // Generate new OTP
    const otp = participant.generateEmailVerificationOTP();
    await participant.save();

    // Send verification email
    try {
      await sendEmail({
        to: emailId,
        subject: "Verify Your Email - Tender Management System",
        html: generateOTPTemplate(participant.companyName, otp),
      });
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);
      return res.status(500).json({
        custom: true,
        status: 500,
        message: "Failed to send verification email. Please try again later.",
        data: null,
      });
    }
    await createTenderLogFunc(
      participant.emailId,
      "RESEND_OTP",
      participant.tenderId
    );

    return res.status(200).json({
      custom: true,
      status: 200,
      message: "Verification OTP sent successfully.",
      data: {
        emailId: participant.emailId,
      },
    });
  } catch (error) {
    console.error("Resend OTP error:", error);
    return res.status(500).json({
      custom: true,
      status: 500,
      message: "Internal server error while resending OTP.",
      data: null,
    });
  }
};

// LOGIN PARTICIPANT WITH JWT TOKEN AND EMAIL VERIFICATION CHECK
const loginParticipant = async (req, res) => {
  const { emailId, password } = req.body;

  // Validate required fields
  if (!emailId || !password) {
    return res.status(400).json({
      custom: true,
      status: 400,
      message: "Email, password, are required.",
      data: null,
    });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(emailId)) {
    return res.status(400).json({
      custom: true,
      status: 400,
      message: "Please provide a valid email address.",
      data: null,
    });
  }

  try {
    const participant = await tblTenderParticipant.findOne({
      where: {
        emailId: emailId.trim().toLowerCase(),
      },
      include: [
        {
          model: tblTender,
          attributes: [
            "id",
            "tenderTitle",
            "referenceNo",
            "lastDateSubmission",
          ],
        },
      ],
    });

    if (!participant) {
      return res.status(401).json({
        custom: true,
        status: 401,
        message: "Invalid email",
        data: null,
      });
    }

    // Check password
    const isPasswordValid = await participant.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        custom: true,
        status: 401,
        message: "Invalid password.",
        data: null,
      });
    }

    // Check if email is verified
    if (!participant.isEmailVerified) {
      // Check if there's an existing OTP that hasn't expired
      const hasValidOTP =
        participant.emailVerificationOTP &&
        participant.emailVerificationExpires &&
        Date.now() < participant.emailVerificationExpires;

      if (!hasValidOTP) {
        // Generate new OTP if none exists or it's expired
        const otp = participant.generateEmailVerificationOTP();
        await participant.save();

        // Send verification email
        try {
          await sendEmail({
            to: participant.emailId,
            subject: "Verify Your Email - Tender Management System",
            html: generateOTPTemplate(participant.companyName, otp),
          });
        } catch (emailError) {
          console.error("Failed to send verification email:", emailError);
          // Continue even if email fails to send
        }
      }

      return res.status(403).json({
        custom: true,
        status: 403,
        message:
          "Email not verified. Please check your email for verification instructions.",
        data: {
          emailId: participant.emailId,
          isEmailVerified: false,
          requiresVerification: true,
        },
      });
    }

    const tokenPayload = {
      user_code: participant.emailId,
      user_type: "TENDER_PARTICIPANT",
      user_name: participant.companyName,
      user_id: participant.id,
    };

    // Generate JWT token
    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });

    // Remove sensitive data from response
    const participantResponse = {
      ...participant.toJSON(),
      token, // Include token in response
    };

    delete participantResponse.password;
    delete participantResponse.resetPasswordToken;
    delete participantResponse.resetPasswordExpires;
    delete participantResponse.emailVerificationOTP;
    delete participantResponse.emailVerificationExpires;
    await createTenderLogFunc(
      participantResponse.emailId,
      "LOGIN",
      participantResponse.tenderId
    );

    return res.status(200).json({
      custom: true,
      status: 200,
      message: "Login successful.",
      data: participantResponse,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      custom: true,
      status: 500,
      message: "Internal server error during login.",
      data: null,
    });
  }
};

// FORGOT PASSWORD
const forgotPassword = Exc(async (req, res) => {
  const { emailId, tenderId } = req.body;

  const participant = await tblTenderParticipant.findOne({
    where: { emailId, tenderId },
    include: [
      {
        model: tblTender,
        attributes: ["tenderTitle"],
      },
    ],
  });

  if (!participant) {
    return {
      custom: true,
      status: 404,
      message: "No account found with this email for the specified tender.",
      data: null,
    };
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetPasswordToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");
  const resetPasswordExpires = Date.now() + 30 * 60 * 1000; // 30 minutes

  await participant.update({
    resetPasswordToken,
    resetPasswordExpires,
  });

  // Generate reset URL
  const resetURL = `${req.protocol}://${req.get(
    "host"
  )}/api/participants/reset-password/${resetToken}`;

  // Generate email template
  const emailHtml = generatePasswordResetTemplate(
    participant.companyName,
    resetURL
  );

  // Send email
  try {
    await sendEmail({
      from: `"Tender Management System" ${process.env.EMAIL_USER}`,
      to: participant.emailId,
      subject: `Password Reset Request - ${participant.tblTender.tenderTitle}`,
      html: emailHtml,
      text: `You requested a password reset. Please use this link: ${resetURL} (Expires in 30 minutes)`,
    });

    return {
      custom: true,
      status: 200,
      message: "Password reset link has been sent to your email address.",
      data: null,
    };
  } catch (error) {
    // Reset token if email fails
    await participant.update({
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    await createTenderLogFunc(
      participant.emailId,
      "FORGOT_PASSWORD",
      participant.tenderId
    );

    return {
      custom: true,
      status: 500,
      message: "Error sending email. Please try again later.",
      data: null,
    };
  }
});

// RESET PASSWORD
const resetPassword = Exc(async (req, res) => {
  const { token } = req.params;
  const { password, confirmPassword } = req.body;

  if (password !== confirmPassword) {
    return {
      custom: true,
      status: 400,
      message: "Passwords do not match.",
      data: null,
    };
  }

  const participant = await tblTenderParticipant.findOne({
    where: {
      resetPasswordToken: token,
      resetPasswordExpires: { [Sequelize.Op.gt]: Date.now() },
    },
  });

  if (!participant) {
    return {
      custom: true,
      status: 400,
      message: "Invalid or expired reset token.",
      data: null,
    };
  }

  await participant.update({
    password,
    resetPasswordToken: null,
    resetPasswordExpires: null,
  });
  await createTenderLogFunc(
    participant.emailId,
    "RESET_PASSWORD",
    participant.tenderId
  );

  return {
    custom: true,
    status: 200,
    message: "Password reset successfully.",
    data: null,
  };
});

// GET PARTICIPANT PROFILE
const getParticipantProfile = Exc(async (req, res) => {
  const { id } = req.params;

  const participant = await tblTenderParticipant.findByPk(id, {
    attributes: {
      exclude: [
        "password",
        "confirmPassword",
        "resetPasswordToken",
        "resetPasswordExpires",
      ],
    },
    include: [
      {
        model: tblTender,
        attributes: ["id", "tenderTitle", "referenceNo", "lastDateSubmission"],
      },
    ],
  });

  if (!participant) {
    return {
      custom: true,
      status: 200,
      message: "Participant not found.",
      data: null,
    };
  }

  return {
    custom: true,
    status: 200,
    message: "Participant profile retrieved successfully.",
    data: participant,
  };
});

// GET ALL PARTICIPANT PROFILES
const getAllParticipantProfiles = Exc(async (req, res) => {
  const participants = await tblTenderParticipant.findAll({
    attributes: {
      exclude: [
        "password",
        "confirmPassword",
        "resetPasswordToken",
        "resetPasswordExpires",
      ],
    },
    include: [
      {
        model: tblTender,
        attributes: ["id", "tenderTitle", "referenceNo", "lastDateSubmission"],
      },
    ],
    // Optional: Add ordering
    order: [["createdAt", "DESC"]],
    // Optional: Add pagination
    // limit: parseInt(req.query.limit) || 50,
    // offset: parseInt(req.query.offset) || 0
  });

  if (!participants || participants.length === 0) {
    return {
      custom: true,
      status: 200,
      message: "No participants found.",
      data: [],
    };
  }

  return {
    custom: true,
    status: 200,
    message: "Participant profiles retrieved successfully.",
    data: participants,
    // Optional: Add count for frontend pagination
    // totalCount: await tblTenderParticipant.count()
  };
});

module.exports = {
  registerParticipant,
  loginParticipant,
  forgotPassword,
  resetPassword,
  getParticipantProfile,
  verifyEmail,
  resendVerificationOTP,
  getAllParticipantProfiles,
};
