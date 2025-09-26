const Sequelize = require("sequelize");
const {sequelize} = require("../utils/dbConfig");

const tblUser = require("./tblUser");
const tblJob = require("./jobDetails");
const tblApplicant = require("./tblApplicant");
const tblApplication = require("./tblApplication");
const tblInquiry = require("./Inquiry");
const tblBlog = require("./tblBlog");
const tblHRCompliance = require("./tblHrCompliance");
const tblAnnualReport = require("./tblAnnualReports");
const tblPolicy = require("./tblPolicies");
const tblTender =require("./tender")
const tblTenderParticipant= require("./tenderParticipants")
const tblTenderLog =require("./tenderLogs")
const tblHomeStats=require("./home")
const tblOrgServices=require("./org&Services")
// tblJob.belongsTo(tblUser, { foreignKey: 'PostedBy' });
// tblUser.hasMany(tblJob, { foreignKey: 'PostedBy' });

// tblApplication.belongsTo(tblJob, { foreignKey: 'JobId' });
// tblJob.hasMany(tblApplication, { foreignKey: 'JobId' });
// tblApplicant.js
tblApplicant.hasMany(tblApplication, { foreignKey: "ApplicantId" });
tblApplication.belongsTo(tblApplicant, { foreignKey: "ApplicantId" });

tblApplication.belongsTo(tblJob, { foreignKey: 'JobId' });
tblJob.hasMany(tblApplication, { foreignKey: 'JobId' });

tblUser.hasMany(tblBlog, { foreignKey: "StatusBy" });
tblBlog.belongsTo(tblUser, { foreignKey: "StatusBy" });

  tblTender.hasMany(tblTenderParticipant, { foreignKey: "tenderId" });
  tblTenderParticipant.belongsTo(tblTender, { foreignKey: "tenderId" });
 tblTenderLog.belongsTo(tblTender, {
  foreignKey: 'tenderId',
  as: 'tender' 
});

module.exports = {
    tblUser,
    tblJob,
    tblApplicant,
    tblApplication,
    tblInquiry,
    tblBlog,
    tblHRCompliance,
    tblAnnualReport,
    tblPolicy,
    tblTender,
    tblTenderParticipant,
    tblTenderLog,
    tblHomeStats,
    tblOrgServices,
    sequelize,
    Sequelize
};
