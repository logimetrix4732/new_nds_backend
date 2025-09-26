const Sequelize = require("sequelize");
const {tblTenderLog,tblTender} = require("../models/index");
const { throwError, Exc } = require("../validation/validation");

// CREATE TENDER LOG
const createTenderLog = Exc(async (req, res) => {
  const { email, status, tenderId, data } = req.body;

  const newLog = await tblTenderLog.create({
    email,
    status,
    tenderId,
    data: data,
  });

  return {
    custom: true,
    status: 201,
    message: "Tender log created successfully.",
    data: newLog,
  };
});

// GET ALL TENDER LOGS WITH OPTIONAL FILTERS AND TENDER DETAILS
const getTenderLogs = Exc(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    email,
    status,
    tenderId,
    startDate,
    endDate,
    sortBy = "createdAt",
    sortOrder = "DESC",
  } = req.query;

  const offset = (page - 1) * limit;

  let whereClause = {};

  // Filter by email (partial match)
  if (email) {
    whereClause.email = { [Sequelize.Op.like]: `%${email}%` };
  }

  // Filter by status (exact match)
  if (status) {
    whereClause.status = status;
  }

  // Filter by tenderId (exact match)
  if (tenderId) {
    whereClause.tenderId = tenderId;
  }

  // Filter by date range
  if (startDate && endDate) {
    whereClause.createdAt = {
      [Sequelize.Op.between]: [new Date(startDate), new Date(endDate)],
    };
  } else if (startDate) {
    whereClause.createdAt = { [Sequelize.Op.gte]: new Date(startDate) };
  } else if (endDate) {
    whereClause.createdAt = { [Sequelize.Op.lte]: new Date(endDate) };
  }

  // Validate sort fields to prevent SQL injection
  const validSortFields = ["createdAt", "email", "status", "tenderId"];
  const finalSortBy = validSortFields.includes(sortBy) ? sortBy : "createdAt";
  const finalSortOrder = sortOrder.toUpperCase() === "ASC" ? "ASC" : "DESC";

  try {
    const { count, rows } = await tblTenderLog.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: offset,
      order: [[finalSortBy, finalSortOrder]],
      include: [
        {
          model: tblTender,
          as: 'tender',
          attributes: [
            'id',
            'tenderTitle',
            'referenceNo'
          ],
          required: false // Left join to include logs even if tender is deleted
        }
      ]
    });

    return {
      custom: true,
      status: 200,
      message: "Tender logs retrieved successfully.",
      data: {
        logs: rows,
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit),
        filters: {
          email,
          status,
          tenderId,
          startDate,
          endDate,
          sortBy: finalSortBy,
          sortOrder: finalSortOrder,
        },
      },
    };
  } catch (error) {
    console.error("Error fetching tender logs:", error);
    return {
      custom: true,
      status: 500,
      message: "Internal server error while fetching logs.",
      data: null,
    };
  }
});
// GET TENDER LOG BY ID
const getTenderLogById = Exc(async (req, res) => {
  const { id } = req.params;

  const log = await tblTenderLog.findByPk(id);

  if (!log) {
    return {
      custom: true,
      status: 200,
      message: "Tender log not found.",
      data: null,
    };
  }

  return {
    custom: true,
    status: 200,
    message: "Tender log retrieved successfully.",
    data: log,
  };
});

// DELETE TENDER LOG
const deleteTenderLog = Exc(async (req, res) => {
  const { id } = req.params;

  const log = await tblTenderLog.findByPk(id);

  if (!log) {
    return {
      custom: true,
      status: 404,
      message: "Tender log not found.",
      data: null,
    };
  }

  await log.destroy();

  return {
    custom: true,
    status: 200,
    message: "Tender log deleted successfully.",
    data: null,
  };
});

// Helper function to generate descriptive log messages
const generateLogMessage = (status, tenderId = null) => {
  const messages = {
    LOGIN: "User logged in",
    VERIFY: "User verified account",
    REGISTER: "User registered account",
    FORGOT_PASSWORD: "User requested password reset",
    RESET_PASSWORD: "User reset password",
    RESEND_OTP: "User requested OTP resend",
    VIEW: `User viewed tender details (ID: ${tenderId})`,
    CREATE: `User created tender (ID: ${tenderId})`,
    UPDATE: `User updated tender (ID: ${tenderId})`,
    DELETE: `User deleted tender (ID: ${tenderId})`,
  };

  return (
    messages[status] ||
    `User performed ${status} action${tenderId ? ` (ID: ${tenderId})` : ""}`
  );
};
const createTenderLogFunc = async (email, status, tenderId = null) => {
  try {
    const message = generateLogMessage(status, tenderId);

    // Validate status
    const validStatuses = [
      "CREATE",
      "UPDATE",
      "VIEW",
      "DELETE",
      "REGISTER",
      "LOGIN",
      "VERIFY",
      "FORGOT_PASSWORD",
      "RESET_PASSWORD",
      "RESEND_OTP",
    ];
    if (!validStatuses.includes(status)) {
      throw new Error(
        `Invalid status. Must be one of: ${validStatuses.join(", ")}`
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error("Invalid email format");
    }

    const log = await tblTenderLog.create({
      email,
      status,
      tenderId,
      message,
    });

    return log;
  } catch (error) {
    console.error("Error creating tender log:", error.message);
    // Don't throw the error to avoid breaking the main functionality
    // Just log it and continue
    return null;
  }
};

module.exports = {
  createTenderLogFunc,
  createTenderLog,
  getTenderLogs,
  getTenderLogById,
  deleteTenderLog,
};
