const Sequelize = require('sequelize');
const tblTender = require('../models/tender');
const tblTenderParticipant = require('../models/tenderParticipants');
const { throwError, Exc } = require('../validation/validation');
const { createTenderLogFunc } = require('./tenderLog');
// Import the formatDate function
const { formatDate, formatDateFields } = require('../utils/helper'); // Adjust path as needed
// Add this import at the top of your file
const fs = require('fs').promises;
const path = require('path');
const XLSX = require('xlsx');

// Utility to safely parse date or return null
const parseDateOrNull = (value) => {
  if (!value || value === 'null' || value === 'undefined' || value === '') {
    return null;
  }

  // If it's already a Date object and valid
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value;
  }

  // If it's a string that looks like "Invalid date", return null
  if (typeof value === 'string' && value.toLowerCase().includes('invalid')) {
    return null;
  }

  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

// CREATE NEW TENDER
const createTender = Exc(async (req, res) => {
  const {
    tenderTitle,
    referenceNo,
    description,
    startDate,
    estimatedValues,
    location,
    preBidMeeting,
    lastDateSubmission,
    bidOpenning,
    corrigendum,
    tenderCard,
  } = req.body;
  const user_code = req.decodedToken?.data?.user_code;

  // Check if reference number already exists
  const existingTender = await tblTender.findOne({ where: { referenceNo } });
  if (existingTender) {
    return {
      custom: true,
      status: 400,
      message: 'Tender with this reference number already exists.',
      data: null,
    };
  }

  // Determine TenderType based on file field names
  let tenderType = null;
  const tenderFile = req.files.find((file) => file.fieldname === 'tenderFile');
  const corrigendumFile = req.files.find(
    (file) => file.fieldname === 'corrigendumFile',
  );

  if (tenderFile) {
    tenderType = 'TENDER';
  } else if (corrigendumFile) {
    tenderType = 'CORRIGENDUM';
  } else {
    throwError('Either tenderFile or corrigendumFile is required', 400);
  }

  const uploadDir = path.join(__dirname, '../../tenderDocs', tenderType);

  // Create directory if it doesn't exist
  try {
    await fs.mkdir(uploadDir, { recursive: true });
  } catch (error) {
    console.error('Error creating directory:', error);
    throwError('Failed to create upload directory', 500);
  }

  // Helper: save a single file
  const saveFile = async (file) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `NDDB_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 6)}${ext}`;
    const fullPath = path.join(uploadDir, filename).replace(/\\/g, '/');

    try {
      if (file.buffer) {
        await fs.writeFile(fullPath, file.buffer);
      } else if (file.path) {
        await fs.copyFile(file.path, fullPath);
        await fs.unlink(file.path);
      }
      return `/tenderDocs/${tenderType}/${filename}`;
    } catch (error) {
      console.error('Error saving file:', error);
      throwError('Failed to save file', 500);
    }
  };

  // Helper: extract filename from file object
  const extractFileName = (file) => {
    if (!file) return null;
    const originalName = path.parse(file.originalname).name;
    return originalName;
  };

  let newTender;
  let tenderFilePath = null;
  let CorrigendumFilePath = null;
  let tenderFileName = null;
  let CorrigendumFileName = null;

  // Save tender file if present and extract filename
  if (tenderFile) {
    tenderFilePath = await saveFile(tenderFile);
    tenderFileName = extractFileName(tenderFile);
  }

  // Save corrigendum file if present and extract filename
  if (corrigendumFile) {
    CorrigendumFilePath = await saveFile(corrigendumFile);
    CorrigendumFileName = extractFileName(corrigendumFile);
  }

  // Enhanced date parsing with validation
  const parseDateSafely = (dateValue) => {
    const parsed = parseDateOrNull(dateValue);

    // Additional check to ensure we don't pass invalid Date objects
    if (parsed instanceof Date && isNaN(parsed.getTime())) {
      return null;
    }

    return parsed;
  };

  newTender = await tblTender.create({
    tenderTitle: tenderTitle || null,
    referenceNo: referenceNo || null,
    description: description || null,
    startDate: parseDateSafely(startDate),
    estimatedValues: estimatedValues || null,
    location: location || null,
    preBidMeeting: parseDateSafely(preBidMeeting),
    lastDateSubmission: parseDateSafely(lastDateSubmission),
    bidOpenning: parseDateSafely(bidOpenning),
    corrigendum: corrigendum || null,
    tenderCard: tenderCard || null,
    tenderType: tenderType,
    tenderFilePath,
    CorrigendumFilePath,
    tenderFileName,
    CorrigendumFileName,
  });

  await createTenderLogFunc(user_code, 'CREATE', newTender.id);

  return {
    custom: true,
    status: 201,
    message: 'Tender created successfully.',
    data: newTender,
  };
});

// GET ALL TENDERS
const getAllTenders = Exc(async (req, res) => {
  const user_code = req.decodedToken?.data?.user_code;

  const tenders = await tblTender.findAll({
    where: {
      // You can add filters here if needed, e.g., status filters
    },
    attributes: {
      exclude: ['updatedAt'],
    },
    order: [['createdAt', 'DESC']],
  });

  // Alternative approach if you don't have Sequelize associations set up:
  const tendersWithParticipants = await Promise.all(
    tenders.map(async (tender) => {
      const participants = await tblTenderParticipant.findAll({
        where: { tenderId: tender.id },
        attributes: {
          exclude: [
            'password',
            'confirmPassword',
            'resetPasswordToken',
            'resetPasswordExpires',
          ],
        },
      });

      const tenderData = tender.toJSON();

      // Format all date fields using the imported function
      return {
        ...tenderData,
        startDate: formatDate(tenderData.startDate),
        preBidMeeting: formatDate(tenderData.preBidMeeting),
        lastDateSubmission: formatDate(tenderData.lastDateSubmission),
        bidOpenning: formatDate(tenderData.bidOpenning),
        participants: participants.length,
      };
    }),
  );

  return {
    custom: true,
    status: 200,
    message: 'Tenders retrieved successfully.',
    data: tendersWithParticipants,
  };
});
// GET TENDER BY ID (Alternative approach without associations)
const getTenderById = Exc(async (req, res) => {
  const { id } = req.params;
  const { TenderType } = req.query;
  const user_code = req.decodedToken?.data?.user_code;

  const tender = await tblTender.findOne({
    where: { id },
    attributes: {
      exclude: ['updatedAt'],
    },
  });

  if (!tender) {
    return {
      custom: true,
      status: 200,
      message: 'Tender not found.',
      data: null,
    };
  }

  // Get participants for this tender
  const participants = await tblTenderParticipant.findAll({
    where: { tenderId: tender.id },
    attributes: {
      exclude: [
        'password',
        'confirmPassword',
        'resetPasswordToken',
        'resetPasswordExpires',
      ],
    },
  });

  // Add participants to tender data
  const tenderWithParticipants = {
    ...tender.toJSON(),
    startDate: formatDate(tender.startDate),
    preBidMeeting: formatDate(tender.preBidMeeting),
    lastDateSubmission: formatDate(tender.lastDateSubmission),
    bidOpenning: formatDate(tender.bidOpenning),
    participants: participants.length,
  };

  let file;
  if (TenderType === 'TENDER') {
    file = {
      path: tender.tenderFilePath,
      name: tender.tenderFileName,
    };
  } else if (TenderType === 'CORRIGENDUM') {
    file = {
      path: tender.CorrigendumFilePath,
      name: tender.CorrigendumFileName,
    };
  }

  await createTenderLogFunc(user_code, 'VIEW', tender.id);

  // If TenderType is specified, return file data, otherwise return full tender data with participants
  if (TenderType) {
    return {
      custom: true,
      status: 200,
      message: 'Tender file successfully.',
      data: file,
    };
  } else {
    return {
      custom: true,
      status: 200,
      message: 'Tender retrieved successfully.',
      data: tenderWithParticipants,
    };
  }
});
// UPDATE TENDER
const updateTender = Exc(async (req, res) => {
  const { id } = req.params;
  const {
    tenderTitle,
    referenceNo,
    description,
    startDate,
    estimatedValues,
    location,
    preBidMeeting,
    lastDateSubmission,
    bidOpenning,
    corrigendum,
    tenderCard,
  } = req.body;
  const user_code = req.decodedToken?.data?.user_code;

  const tender = await tblTender.findByPk(id);
  if (!tender) {
    return {
      custom: true,
      status: 404,
      message: 'Tender not found.',
      data: null,
    };
  }

  // If referenceNo is being updated, check for duplicates
  if (referenceNo && referenceNo !== tender.referenceNo) {
    const existingTender = await tblTender.findOne({
      where: { referenceNo: referenceNo },
    });
    if (existingTender) {
      return {
        custom: true,
        status: 400,
        message: 'Another tender with this reference number already exists.',
        data: null,
      };
    }
  }

  // Determine TenderType based on file field names
  let tenderType = tender.tenderType; // Keep existing type by default
  const tenderFile = req.files?.find((file) => file.fieldname === 'tenderFile');
  const corrigendumFile = req.files?.find(
    (file) => file.fieldname === 'corrigendumFile',
  );

  // Update tenderType only if new files are provided
  if (tenderFile) {
    tenderType = 'TENDER';
  } else if (corrigendumFile) {
    tenderType = 'CORRIGENDUM';
  }

  // Enhanced date parsing with validation
  const parseDateSafely = (dateValue) => {
    const parsed = parseDateOrNull(dateValue);

    // Additional check to ensure we don't pass invalid Date objects
    if (parsed instanceof Date && isNaN(parsed.getTime())) {
      return null;
    }

    return parsed;
  };

  // Helper: save a single file (only if file exists)
  const saveFile = async (file, fileType) => {
    if (!file) return null;

    const uploadDir = path.join(__dirname, '../../tenderDocs', fileType);

    // Create directory if it doesn't exist
    try {
      await fs.mkdir(uploadDir, { recursive: true });
    } catch (error) {
      console.error('Error creating directory:', error);
      throwError('Failed to create upload directory', 500);
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `NDDB_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 6)}${ext}`;
    const fullPath = path.join(uploadDir, filename).replace(/\\/g, '/');

    try {
      // Always use buffer if available (for memory storage)
      if (file.buffer) {
        await fs.writeFile(fullPath, file.buffer);
      }
      // Only use file.path if it exists and is a string
      else if (file.path && typeof file.path === 'string') {
        await fs.copyFile(file.path, fullPath);
        await fs.unlink(file.path);
      } else {
        throw new Error('No valid file data found');
      }
      return `/tenderDocs/${fileType}/${filename}`;
    } catch (error) {
      console.error('Error saving file:', error);
      throwError('Failed to save file', 500);
    }
  };

  // Helper: extract filename from file object
  const extractFileName = (file) => {
    if (!file) return null;
    const originalName = path.parse(file.originalname).name;
    return originalName;
  };

  // Helper: delete a file asynchronously
  const deleteFile = async (filePath) => {
    if (filePath) {
      const fullPath = path.join(__dirname, '../../', filePath);

      try {
        // Check if file exists using access() method
        try {
          await fs.access(fullPath);
          // File exists, so delete it
          await fs.unlink(fullPath);
          console.log(`Deleted file: ${fullPath}`);
        } catch (accessError) {
          if (accessError.code === 'ENOENT') {
            console.warn(`File not found: ${fullPath}`);
          } else {
            console.error(
              `Error accessing file ${fullPath}:`,
              accessError.message,
            );
          }
          return; // Exit if file doesn't exist or can't be accessed
        }
      } catch (err) {
        console.error(`Error deleting file ${fullPath}:`, err.message);
      }
    }
  };

  // Prepare update data with safe date parsing
  const updateData = {
    tenderTitle: tenderTitle !== undefined ? tenderTitle : tender.tenderTitle,
    referenceNo: referenceNo !== undefined ? referenceNo : tender.referenceNo,
    description: description !== undefined ? description : tender.description,
    startDate:
      startDate !== undefined ? parseDateSafely(startDate) : tender.startDate,
    estimatedValues:
      estimatedValues !== undefined ? estimatedValues : tender.estimatedValues,
    location: location !== undefined ? location : tender.location,
    preBidMeeting:
      preBidMeeting !== undefined
        ? parseDateSafely(preBidMeeting)
        : tender.preBidMeeting,
    lastDateSubmission:
      lastDateSubmission !== undefined
        ? parseDateSafely(lastDateSubmission)
        : tender.lastDateSubmission,
    bidOpenning:
      bidOpenning !== undefined
        ? parseDateSafely(bidOpenning)
        : tender.bidOpenning,
    corrigendum: corrigendum !== undefined ? corrigendum : tender.corrigendum,
    tenderCard: tenderCard !== undefined ? tenderCard : tender.tenderCard,
    tenderType: tenderType, // Include the determined tenderType
  };

  // Handle file updates
  // Process tender file if provided
  if (tenderFile) {
    // Delete old tender file if exists
    if (tender.tenderFilePath) {
      await deleteFile(tender.tenderFilePath);
    }

    // Save new tender file and extract filename
    const tenderFilePath = await saveFile(tenderFile, 'TENDER');
    updateData.tenderFilePath = tenderFilePath;
    updateData.tenderFileName = extractFileName(tenderFile);
  }

  // Process corrigendum file if provided
  if (corrigendumFile) {
    // Delete old corrigendum file if exists - note the capital 'C' to match schema
    if (tender.CorrigendumFilePath) {
      await deleteFile(tender.CorrigendumFilePath);
    }

    // Save new corrigendum file and extract filename - use capital 'C' to match database column name
    const CorrigendumFilePath = await saveFile(corrigendumFile, 'CORRIGENDUM');
    updateData.CorrigendumFilePath = CorrigendumFilePath; // Capital 'C' here
    updateData.CorrigendumFileName = extractFileName(corrigendumFile); // Capital 'C' here
  }

  // Clean up: if fields are explicitly set to empty string, set them to null
  const fieldsToClean = [
    'tenderTitle',
    'referenceNo',
    'description',
    'estimatedValues',
    'location',
    'corrigendum',
    'tenderCard',
  ];

  fieldsToClean.forEach((field) => {
    if (updateData[field] === '') {
      updateData[field] = null;
    }
  });

  // Update the tender record
  const updatedTender = await tender.update(updateData);
  await createTenderLogFunc(user_code, 'UPDATE', updatedTender.id);

  return {
    custom: true,
    status: 200,
    message: 'Tender updated successfully.',
    data: updatedTender,
  };
});
// DELETE TENDER
const deleteTender = Exc(async (req, res) => {
  const { id } = req.params;
  const user_code = req.decodedToken?.data?.user_code;
  const tender = await tblTender.findByPk(id);
  if (!tender) {
    return {
      custom: true,
      status: 404,
      message: 'Tender not found.',
      data: null,
    };
  }

  // Helper: delete a file asynchronously
  const deleteFile = async (filePath) => {
    if (filePath) {
      const fullPath = path.join(__dirname, '../../', filePath);

      try {
        // Check if file exists using access() method
        try {
          await fs.access(fullPath);
          // File exists, so delete it
          await fs.unlink(fullPath);
          console.log(`Deleted file: ${fullPath}`);
        } catch (accessError) {
          if (accessError.code === 'ENOENT') {
            console.warn(`File not found: ${fullPath}`);
          } else {
            console.error(
              `Error accessing file ${fullPath}:`,
              accessError.message,
            );
          }
          return; // Exit if file doesn't exist or can't be accessed
        }
      } catch (err) {
        console.error(`Error deleting file ${fullPath}:`, err.message);
      }
    }
  };

  // Delete both tender file and corrigendum file if they exist
  try {
    await Promise.all([
      deleteFile(tender.tenderFilePath),
      deleteFile(tender.CorrigendumFilePath),
    ]);
  } catch (error) {
    console.error('Error deleting files:', error);
    // Continue with tender deletion even if file deletion fails
  }

  // Delete the tender record from database
  await tender.destroy();
  await createTenderLogFunc(user_code, 'DELETE', tender.id);

  return {
    custom: true,
    status: 200,
    message: 'Tender deleted successfully.',
    data: null,
  };
});

// GET ALL TENDER DATA FOR EXCEL EXPORT (NO FILTERS)
const exportTendersToExcel = Exc(async (req, res) => {
  try {
    // Fetch all tender data with all necessary fields
    const tenders = await tblTender.findAll({
      attributes: [
        'id',
        'tenderTitle',
        'referenceNo',
        'description',
        'startDate',
        'estimatedValues',
        'location',
        'preBidMeeting',
        'lastDateSubmission',
        'bidOpenning',
        'corrigendum',
        'tenderCard',
        'tenderFilePath',
        'tenderFileName',
        'CorrigendumFilePath',
        'CorrigendumFileName',
        'createdAt',
        'updatedAt',
      ],
      order: [['createdAt', 'DESC']],
      raw: true, // Get plain objects instead of model instances
    });

    if (tenders.length === 0) {
      return res.status(200).json({
        custom: true,
        status: 200,
        message: 'No tender data found.',
        data: null,
      });
    }

    // Prepare data for Excel
    const excelData = tenders.map((tender) => ({
      ID: tender.id,
      'Tender Title': tender.tenderTitle,
      'Reference No': tender.referenceNo,
      Description: tender.description,
      'Start Date': tender.startDate
        ? new Date(tender.startDate).toLocaleDateString()
        : '',
      'Estimated Value': tender.estimatedValues,
      Location: tender.location,
      'Pre-Bid Meeting': tender.preBidMeeting
        ? new Date(tender.preBidMeeting).toLocaleString()
        : '',
      'Last Date Submission': tender.lastDateSubmission
        ? new Date(tender.lastDateSubmission).toLocaleDateString()
        : '',
      'Bid Opening': tender.bidOpenning
        ? new Date(tender.bidOpenning).toLocaleString()
        : '',
      'Corrigendum Status': tender.corrigendum,
      'Tender Card Status': tender.tenderCard,
      'Tender File Path': tender.tenderFilePath,
      'Tender File Name': tender.tenderFileName,
      'Corrigendum File Path': tender.CorrigendumFilePath,
      'Corrigendum File Name': tender.CorrigendumFileName,
      'Created At': new Date(tender.createdAt).toLocaleString(),
      'Updated At': new Date(tender.updatedAt).toLocaleString(),
    }));

    // Create a new workbook
    const workbook = XLSX.utils.book_new();

    // Convert data to worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Tenders');

    // Set column widths for better readability
    const colWidths = [
      { wch: 10 }, // ID
      { wch: 30 }, // Tender Title
      { wch: 20 }, // Reference No
      { wch: 40 }, // Description
      { wch: 15 }, // Start Date
      { wch: 20 }, // Estimated Value
      { wch: 20 }, // Location
      { wch: 20 }, // Pre-Bid Meeting
      { wch: 20 }, // Last Date Submission
      { wch: 20 }, // Bid Opening
      { wch: 18 }, // Corrigendum Status
      { wch: 18 }, // Tender Card Status
      { wch: 30 }, // Tender File Path
      { wch: 25 }, // Tender File Name
      { wch: 30 }, // Corrigendum File Path
      { wch: 25 }, // Corrigendum File Name
      { wch: 20 }, // Created At
      { wch: 20 }, // Updated At
    ];

    worksheet['!cols'] = colWidths;

    // Set response headers for file download
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=tenders_export_${Date.now()}.xlsx`,
    );

    // Generate buffer and send response
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.send(buffer);
  } catch (error) {
    console.error('Error exporting tenders to Excel:', error);
    return res.status(500).json({
      custom: true,
      status: 500,
      message: 'Internal server error while exporting data.',
      data: null,
    });
  }
});
module.exports = {
  getAllTenders,
  getTenderById,
  createTender,
  updateTender,
  deleteTender,
  exportTendersToExcel,
};
