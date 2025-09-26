const express = require("express");
const {
  registerUser,
  userLogin,
  createJob,
  updatePostedJob,
  updateApplicationStatus,
  getAppliedList,
  getDashboardData,
} = require("../controller/RecruiterController");
const {
  authentication,
  authorization,
  adminCheck,
  optionalAuth,
} = require("../middleware/middleware");
const {
  getAllJobs,
  getParticularJobDetails,
} = require("../controller/JobDetailsController");
const {
  applyForJob,
  getApplicantDetails,
  applicationStatus,
  downloadResume,
} = require("../controller/ApplicantController");
const {
  sendHRReport,
  contactUsinquiry,
} = require("../controller/SendEmailToHr");
const {
  createBlog,
  updateStatus,
  getAllBlogs,
  getAllPostedBlogs,
} = require("../controller/BlogController");
// const upload = require('../middleware/upload');
const {
  createPublication,
  getPublication,
  deletePublication,
  updatePublication,
} = require("../controller/PublicationController");
const {
  getAllTenders,
  getTenderById,
  createTender,
  updateTender,
  deleteTender,
  exportTendersToExcel,
} = require("../controller/TenderController");

const {
  registerParticipant,
  loginParticipant,
  forgotPassword,
  resetPassword,
  getParticipantProfile,
  verifyEmail,
  resendVerificationOTP,
  getAllParticipantProfiles,
} = require("../controller/tenderParticipants");
const router = express.Router();

const { getDashboardAnalytics } = require("../controller/dashboard");

const {
  createTenderLog,
  getTenderLogs,
  getTenderLogById,
  deleteTenderLog,
} = require("../controller/tenderLog");

const {
  createHomeStats,
  getAllHomeStats,
  updateHomeStats,
  deleteHomeStats,
} = require("../controller/home");

const {
  createOrgService,
  getAllOrgServices,
  getOrgServiceById,
  updateOrgService,
  deleteOrgService,
} = require("../controller/org&Services");

router.get("/test-me", async (req, res) => {
  return res.status(200).send({ status: true, message: "Api works fine" });
});

router.post("/registerUser", registerUser);
router.post("/login", userLogin);
router.post("/createJob", authentication, createJob);
router.get("/getjob", getAllJobs);
router.get("/getjob/:id", getParticularJobDetails);
router.put("/updateJob/:id", authentication, authorization, updatePostedJob);
router.post("/apply/:id", applyForJob);
router.get("/getApplicantDetails", getApplicantDetails);
router.get("/getApplicationStatus", applicationStatus);
router.put(
  "/updateStatus/:id",
  authentication,
  authorization,
  updateApplicationStatus
);
router.get("/downloadResume/:id", downloadResume);
router.get("/appliedList/:id", authentication, authorization, getAppliedList);
router.get(
  "/getDashboardData",
  authentication,
  authorization,
  getDashboardData
);
router.post("/inquiry", contactUsinquiry);

router.post("/postBlog", createBlog);
router.put("/blogStatus/:id", authentication, adminCheck, updateStatus);
router.get("/getBlogs", getAllBlogs);
router.get("/getAllPost", authentication, adminCheck, getAllPostedBlogs);

// =====  PUBLICATION ===== //

router.post(
  "/createPublications",
  authentication,
  adminCheck,
  createPublication
);
router.get("/getPublication", optionalAuth, getPublication);
router.delete(
  "/publication/:id",
  authentication,
  adminCheck,
  deletePublication
);
router.put(
  "/publication/update/:id",
  authentication,
  adminCheck,
  updatePublication
);

// Tender routes
router.get("/tenders", getAllTenders);
router.get("/tenders/:id", authentication, getTenderById);
router.post("/tender/create", authentication, createTender);
router.put("/tender/update/:id", authentication, updateTender);
router.delete("/tender/delete/:id", authentication, deleteTender);
router.get("/tenders/excel/export", exportTendersToExcel);

// Tender participant Authentication routes
router.get("/profile/:id", getParticipantProfile);
router.get("/profiles", getAllParticipantProfiles);
router.post("/tender-participant/register", registerParticipant);
router.post("/tender-participant/login", loginParticipant);
router.post("/tender-participant/forgot-password", forgotPassword);
router.put("/tender-participant/reset-password/:token", resetPassword);
router.post("/tender-participant/verify-email", verifyEmail);
router.post("/tender-participant/resend-otp", resendVerificationOTP);

// Tender logs
router.post("/tender-logs/create", createTenderLog);
router.get("/tender-logs", getTenderLogs);
router.get("/tender-logs/:id", getTenderLogById);
router.delete("/tender-logs/:id", deleteTenderLog);

router.get("/dashboard", getDashboardAnalytics);

// Home
router.post("/home/create", createHomeStats);

router.get("/home/fetch", getAllHomeStats);
router.put("/home/update/:id", updateHomeStats);
router.delete("/home/delete/:id", deleteHomeStats);

// Routes
router.post("/org-services/create", createOrgService);
router.get("/org-services/fetch", getAllOrgServices);
router.get("/org-services/:id", getOrgServiceById);
router.put("/org-services/update/:id", updateOrgService);
router.delete("/org-services/delete/:id", deleteOrgService);

router.all("/*", (req, res) => {
  return res
    .status(404)
    .send({ status: false, message: "HTTP Request not found" });
});

module.exports = router;
