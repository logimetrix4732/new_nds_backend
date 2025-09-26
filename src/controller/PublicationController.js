const {
  tblPublication,
  tblAnnualReport,
  tblHRCompliance,
  tblPolicy,
} = require("../models");
const { throwError, Exc } = require("../validation/validation");
const path = require("path");
const fs = require("fs");

// const getPublication = Exc(async (req, res) => {
//   let { publicationType } = req.query;
//   if(!publicationType) throwError(`publication type is mandatory`,400)
//     const isAdmin = req.user?.data?.user_type === 'Admin';
//     const whereClause = {
//       PublicationType: publicationType,
//     };

//     if (!isAdmin) {
//       whereClause.IsActive = true;
//     }
//   let publication = await tblPublication.findAll({
//     where: whereClause,
//     order: [["createdAt", "DESC"]],
//     attributes:{
//       exclude: ["createdAt","updatedAt"]
//     }
//   });
//   if (publication.length == 0) throwError(`Publication not Available`, 404);

//   return {
//     custom: true,
//     status: 200,
//     message: "Publication Retrieved Successfully",
//     data: publication,
//   };
// });

// const createPublication = Exc(async (req, res) => {
//   try {
//     const { publicationType, name, publicationDescription } =
//       req.body;

//     let { user_id } = req.decodedToken.data;
//     const files = req.files || [];

//     const mandatory = [
//       "publicationType",
//       "name",
//       "publicationDescription",
//     ];
//     for (let field of mandatory) {
//       if (!req.body[field]) throwError(`Please fill ${field}`, 400);
//     }

//     if (!files || files.length === 0) {
//       throwError("At least one file is required", 400);
//     }

//     const allowedTypes = ["HR Compliances", "Policies", "Annual Reports"];
//     const safeType = allowedTypes.includes(publicationType)
//       ? publicationType
//       : "Others";

//     // Process uploaded files
//     const savedFiles = await Promise.all(
//       files.map(async (file) => {
//         try {
//           const uploadPath = path.join(
//             __dirname,
//             "../../publicationDocs",
//             safeType
//           );
//           await fs.promises.mkdir(uploadPath, { recursive: true });

//           // Generate unique filename with timestamp
//           const extension = file.originalname.split(".").pop().toLowerCase();
//           const fileName = `NDDB_Pub_${Date.now()}_${Math.random()
//             .toString(36)
//             .substr(2, 9)}.${extension}`;
//           const filePath = path.join(uploadPath, fileName).replace(/\\/g, "/");;

//           // Write file to disk
//           if (file.buffer) {
//             // If using memory storage (multer memoryStorage)
//             await fs.promises.writeFile(filePath, file.buffer);
//           } else if (file.path) {
//             // If using disk storage (multer diskStorage) - move file
//             await fs.promises.copyFile(file.path, filePath);
//             // Remove temporary file
//             await fs.promises.unlink(file.path);
//           }

//           // Create relative path for database storage
//           const relativePath = path.join("publicationDocs", safeType, fileName).replace(/\\/g, "/");;

//           // Return file metadata for database
//           return {
//             fileName: fileName,
//             originalFileName: file.originalname,
//             filePath: relativePath, // Relative path for database
//             fullPath: filePath, // Full system path for reference
//             fileSize: file.size,
//             mimeType: file.mimetype,
//             uploadDate: new Date(),
//           };
//         } catch (fileError) {
//           console.error(
//             `Error processing file ${file.originalname}:`,
//             fileError
//           );
//           throw new Error(`Failed to process file: ${file.originalname}`);
//         }
//       })
//     );
//     // console.log(savedFiles, "__savedfile from here ");
//     // Save to database
//     const publication = await tblPublication.create({
//       PublicationType: safeType,
//       name: name,
//       PublicationDescription: publicationDescription,
//       PublicationDate: new Date().toISOString().split('T')[0],
//       CreatedBy:user_id,
//       File: savedFiles
//     });

//     res.status(201).json({
//       success: true,
//       message: "Publication created successfully.",
//     });
//   } catch (error) {
//     console.error("Error creating publication:", error);

//     // Clean up uploaded files if database save fails
//     if (req.files && req.files.length > 0) {
//       for (const file of req.files) {
//         try {
//           if (file.path && fs.existsSync(file.path)) {
//             await fs.promises.unlink(file.path);
//             console.log(`Cleaned up temporary file: ${file.path}`);
//           }
//         } catch (cleanupError) {
//           console.error(`Error cleaning up file ${file.path}:`, cleanupError);
//         }
//       }
//     }

//     throw error;
//   }
// });

const createPublication = Exc(async (req, res) => {
  const { publicationType, name, year, description } = req.body;
  const userId = req.decodedToken?.data?.user_id;

  if (!publicationType) throwError("publicationType is required", 400);
  // if (!name) throwError("name is required", 400);
  if (!userId) throwError("User ID missing from token", 401);

  const uploadDir = path.join(
    __dirname,
    "../../publicationDocs",
    publicationType
  );
  await fs.promises.mkdir(uploadDir, { recursive: true });

  const saveFile = async (file) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `NDDB_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 6)}${ext}`;
    const fullPath = path.join(uploadDir, filename).replace(/\\/g, "/");

    if (file.buffer) {
      await fs.promises.writeFile(fullPath, file.buffer);
    } else if (file.path) {
      await fs.promises.copyFile(file.path, fullPath);
      await fs.promises.unlink(file.path);
    }

    return `/publicationDocs/${encodeURIComponent(
      publicationType
    )}/${filename}`;
  };

  let createdData;

  switch (publicationType) {
    case "HR Compliances": {
      const pdfFile = req.files.find((file) => file.fieldname === "pdfFile");
      const thumbnail = req.files.find(
        (file) => file.fieldname === "thumbnail"
      );

      let thumbnailName = null;
      let pdfFileName = null;

      if (!pdfFile) throwError("PDF file is required for HR Compliances", 400);

      // Extract thumbnail original filename
      if (thumbnail) {
        const originalName = path.parse(thumbnail.originalname).name;
        thumbnailName = originalName;
      }

      // Extract PDF original filename
      if (pdfFile) {
        const originalName = path.parse(pdfFile.originalname).name;
        pdfFileName = originalName;
      }

      const pdfPath = await saveFile(pdfFile);
      const thumbPath = thumbnail ? await saveFile(thumbnail) : null;

      createdData = await tblHRCompliance.create({
        name: name,
        isActive: true,
        lastUpdated: new Date(),
        thumbnail: thumbPath,
        pdfFile: pdfPath,
        description: description,
        thumbnailName: thumbnailName,
        pdfFileName: pdfFileName,
        createdBy: userId,
      });

      break;
    }

    case "Annual Reports": {
      if (!year) throwError("Year is required for Annual Reports", 400);

      const pdfHindi = req.files.find((file) => file.fieldname === "pdfHindi");
      const pdfEnglish = req.files.find(
        (file) => file.fieldname === "pdfEnglish"
      );
      const thumbnail = req.files.find(
        (file) => file.fieldname === "thumbnail"
      );

      let thumbnailName = null;
      let pdfHindiName = null;
      let pdfEnglishName = null;

      if (!pdfHindi || !pdfEnglish) {
        throwError(
          "Both Hindi and English PDFs are required for Annual Reports",
          400
        );
      }

      // Extract thumbnail original filename
      if (thumbnail) {
        const originalName = path.parse(thumbnail.originalname).name;
        thumbnailName = originalName;
      }

      // Extract PDF Hindi original filename
      if (pdfHindi) {
        const originalName = path.parse(pdfHindi.originalname).name;
        pdfHindiName = originalName;
      }

      // Extract PDF English original filename
      if (pdfEnglish) {
        const originalName = path.parse(pdfEnglish.originalname).name;
        pdfEnglishName = originalName;
      }

      const pdfHindiPath = await saveFile(pdfHindi);
      const pdfEnglishPath = await saveFile(pdfEnglish);
      const thumbPath = thumbnail ? await saveFile(thumbnail) : null;

      createdData = await tblAnnualReport.create({
        name: name,
        year,
        thumbnail: thumbPath,
        pdfHindi: pdfHindiPath,
        pdfEnglish: pdfEnglishPath,
        thumbnailName: thumbnailName,
        pdfHindiName: pdfHindiName,
        pdfEnglishName: pdfEnglishName,
        createdBy: userId,
        isActive: true,
      });

      break;
    }

    case "Policies": {
      const pdfFile = req.files.find((file) => file.fieldname === "pdfFile");
      if (!pdfFile) throwError("PDF file is required for Policies", 400);

      let pdfFileName = null;

      // Extract PDF original filename
      if (pdfFile) {
        const originalName = path.parse(pdfFile.originalname).name;
        pdfFileName = originalName;
      }

      const pdfPath = await saveFile(pdfFile);

      createdData = await tblPolicy.create({
        name: name,
        pdfFile: pdfPath,
        pdfFileName: pdfFileName,
        createdBy: userId,
        isActive: true,
      });

      break;
    }

    default:
      throwError("Invalid publicationType", 400);
  }

  res.status(201).json({
    success: true,
    message: `${publicationType} created successfully.`,
    data: createdData,
  });
});

const getPublication = Exc(async (req, res) => {
  const { publicationType } = req.query;
  if (!publicationType) throwError(`publication type is mandatory`, 400);

  const isAdmin = req?.user?.data?.user_type === "Admin";
  let model;
  let whereClause = {};

  // Decide which table to query based on type
  switch (publicationType) {
    case "HR Compliances":
      model = tblHRCompliance;
      break;
    case "Annual Reports":
      model = tblAnnualReport;
      break;
    case "Policies":
      model = tblPolicy;
      break;
    default:
      throwError(`Invalid publication type`, 400);
  }

  // If not admin, filter active only
  if (!isAdmin && publicationType == "HR Compliances") {
    whereClause.isActive = true;
  }

  const publications = await model.findAll({
    where: whereClause,
    order: [["updatedAt", "DESC"]],
    attributes: { exclude: ["createdAt", "updatedAt"] },
  });

  if (!publications || publications.length === 0) {
    throwError(`No ${publicationType} found`, 200);
  }

  return {
    custom: true,
    status: 200,
    message: `${publicationType} Retrieved Successfully`,
    data: publications,
  };
});

// const deletePublication = Exc(async (req, res) => {
//   const { id } = req.params;

//   // Step 1: Find the publication by ID
//   const publication = await tblPublication.findOne({ where: { id } });

//   if (!publication) {
//     return res.status(404).json({
//       status: false,
//       message: "Publication not found",
//     });
//   }

//   // Step 2: Delete all files associated with this publication
//   const files = publication.File || []; // in case it's null

//   for (const file of files) {
//     const fullPath = file.fullPath;

//     if (fullPath && fs.existsSync(fullPath)) {
//       try {
//         fs.unlinkSync(fullPath);
//         console.log(`Deleted file: ${fullPath}`);
//       } catch (err) {
//         console.error(`Failed to delete file ${fullPath}:`, err);
//         // You can choose to return error or just log and continue
//       }
//     } else {
//       console.warn(`File not found: ${fullPath}`);
//     }
//   }

//   // Step 3: Delete the publication record from DB
//   await tblPublication.destroy({ where: { id } });

//   return res.status(200).json({
//     status: true,
//     message: "Publication and associated files deleted successfully",
//   });
// });

const deletePublication = Exc(async (req, res) => {
  const { id } = req.params;
  const { publicationType } = req.query;

  if (!publicationType) {
    return res.status(400).json({
      status: false,
      message: "publicationType is required",
    });
  }

  let model;
  let fileFields = [];

  switch (publicationType) {
    case "HR Compliances":
      model = tblHRCompliance;
      fileFields = ["pdfFile", "thumbnail"];
      break;
    case "Annual Reports":
      model = tblAnnualReport;
      fileFields = ["pdfHindi", "pdfEnglish", "thumbnail"];
      break;
    case "Policies":
      model = tblPolicy;
      fileFields = ["pdfFile"];
      break;
    default:
      return res.status(400).json({
        status: false,
        message: "Invalid publicationType",
      });
  }

  const publication = await model.findOne({ where: { id } });

  if (!publication) {
    return res.status(404).json({
      status: false,
      message: "Publication not found",
    });
  }

  // Delete associated files
  for (const field of fileFields) {
    const filePath = publication[field];
    if (filePath) {
      const fullPath = path.join(__dirname, "../../", filePath);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
          console.log(`Deleted file: ${fullPath}`);
        } catch (err) {
          console.error(`Error deleting file ${fullPath}:`, err.message);
        }
      } else {
        console.warn(`File not found: ${fullPath}`);
      }
    }
  }

  // Delete DB record
  await model.destroy({ where: { id } });

  return res.status(200).json({
    status: true,
    message: "Publication and associated files deleted successfully",
  });
});

const updatePublication = Exc(async (req, res) => {
  const { publicationType, name, year, isActive, description } = req.body;
  const userId = req.decodedToken?.data?.user_id;
  const { id } = req.params;

  if (!id) throwError("ID is required", 400);
  if (!publicationType) throwError("publicationType is required", 400);
  if (!userId) throwError("User ID missing from token", 401);

  // Determine the model and file fields based on publication type
  let model;
  let fileFields = [];

  switch (publicationType) {
    case "HR Compliances":
      model = tblHRCompliance;
      fileFields = ["pdfFile", "thumbnail"];
      break;
    case "Annual Reports":
      model = tblAnnualReport;
      fileFields = ["pdfHindi", "pdfEnglish", "thumbnail"];
      break;
    case "Policies":
      model = tblPolicy;
      fileFields = ["pdfFile"];
      break;
    default:
      throwError("Invalid publicationType", 400);
  }

  // Find the existing publication
  const publication = await model.findOne({ where: { id } });

  if (!publication) {
    return res.status(404).json({
      status: false,
      message: "Publication not found",
    });
  }

  const uploadDir = path.join(
    __dirname,
    "../../publicationDocs",
    publicationType
  );
  await fs.promises.mkdir(uploadDir, { recursive: true });

  // Helper: save a single file and delete old file if exists
  const saveFile = async (file, fieldName) => {
    // Delete old file if it exists
    if (publication[fieldName]) {
      // remove leading slash so path.join works
      const relativePath = publication[fieldName].replace(/^\//, "");
      const oldFilePath = path.join(__dirname, "../../", relativePath);

      try {
        await fs.promises.stat(oldFilePath); // check if file exists
        await fs.promises.unlink(oldFilePath);
        console.log(`Deleted old file: ${oldFilePath}`);
      } catch (err) {
        if (err.code !== "ENOENT") {
          console.error(`Error deleting old file ${oldFilePath}:`, err.message);
        }
      }
    }

    // Save new file
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `NDDB_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 6)}${ext}`;
    const fullPath = path.join(uploadDir, filename).replace(/\\/g, "/");

    if (file.buffer) {
      await fs.promises.writeFile(fullPath, file.buffer);
    } else if (file.path) {
      await fs.promises.copyFile(file.path, fullPath);
      await fs.promises.unlink(file.path);
    }

    // Always return encoded path for URL safety
    return `/publicationDocs/${encodeURIComponent(
      publicationType
    )}/${filename}`;
  };

  // Helper: extract filename from file object
  const extractFileName = (file) => {
    if (!file) return null;
    const originalName = path.parse(file.originalname).name;
    return originalName;
  };

  // Prepare update data
  const updateData = {
    lastUpdated: new Date(),
    updatedBy: userId,
  };

  // Add basic fields if provided
  if (name !== undefined) updateData.name = name;
  if (isActive !== undefined) updateData.isActive = isActive;
  if (description !== undefined) updateData.description = description;
  if (year !== undefined && publicationType === "Annual Reports")
    updateData.year = year;

  // Handle file uploads and updates
  switch (publicationType) {
    case "HR Compliances": {
      const pdfFile = req.files.find((file) => file.fieldname === "pdfFile");
      const thumbnail = req.files.find(
        (file) => file.fieldname === "thumbnail"
      );

      if (pdfFile) {
        updateData.pdfFile = await saveFile(pdfFile, "pdfFile");
        updateData.pdfFileName = extractFileName(pdfFile);
      }

      if (thumbnail) {
        updateData.thumbnail = await saveFile(thumbnail, "thumbnail");
        updateData.thumbnailName = extractFileName(thumbnail);
      }

      break;
    }

    case "Annual Reports": {
      const pdfHindi = req.files.find((file) => file.fieldname === "pdfHindi");
      const pdfEnglish = req.files.find(
        (file) => file.fieldname === "pdfEnglish"
      );
      const thumbnail = req.files.find(
        (file) => file.fieldname === "thumbnail"
      );

      if (pdfHindi) {
        updateData.pdfHindi = await saveFile(pdfHindi, "pdfHindi");
        updateData.pdfHindiName = extractFileName(pdfHindi);
      }

      if (pdfEnglish) {
        updateData.pdfEnglish = await saveFile(pdfEnglish, "pdfEnglish");
        updateData.pdfEnglishName = extractFileName(pdfEnglish);
      }

      if (thumbnail) {
        updateData.thumbnail = await saveFile(thumbnail, "thumbnail");
        updateData.thumbnailName = extractFileName(thumbnail);
      }

      break;
    }

    case "Policies": {
      const pdfFile = req.files.find((file) => file.fieldname === "pdfFile");

      if (pdfFile) {
        updateData.pdfFile = await saveFile(pdfFile, "pdfFile");
        updateData.pdfFileName = extractFileName(pdfFile);
      }

      break;
    }
  }

  // Update the publication
  const updatedData = await model.update(updateData, {
    where: { id },
    returning: true,
  });

  res.status(200).json({
    success: true,
    message: `${publicationType} updated successfully.`,
    data: updatedData[1][0], // Returning the updated record
  });
});
module.exports = {
  createPublication,
  getPublication,
  deletePublication,
  updatePublication,
};
