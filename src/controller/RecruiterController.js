const { Op, fn, literal, col } = require("sequelize");
const { tblUser, tblJob, tblApplication, tblApplicant, sequelize } = require("../models");
const { throwError, Exc } = require("../validation/validation");
const bcrypt = require("bcryptjs");
const Jwt = require("jsonwebtoken");

const userLogin = Exc(async (req, res) => {
  let { email, password } = req.body;
  email = email.toLowerCase();

  const userCheck = await tblUser.findOne({
    where: { user_email: email },
    raw: true,
  });
  if (!userCheck) {
    throwError(`Email id ${email} not found`, 404);
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    userCheck.HashPassword
  );
  if (!isPasswordValid) {
    throwError("Incorrect Password.", 400);
  }
  let data = {
    user_code: userCheck.user_email,
    user_type: userCheck.user_type,
    user_name: userCheck.user_name,
    user_id: userCheck.id,
  };

  let token = Jwt.sign(
    {
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
      data,
    },
    process.env.JWT_SECRET
  );
  let refreshToken = Jwt.sign(
    {
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
      data,
    },
    process.env.REFRESH_TOKEN_SECRET
    // { exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 }
  );
  const user_details = {
    token: token,
    user_role: userCheck.user_type,
  };

  // res.cookie('_l_a_t', token, { httpOnly: true, secure: req.secure });
  res.cookie("access_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "None",
  });

  res.cookie("refresh_token", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "None",
  });

  return {
    custom: true,
    status: 200,
    message: `${userCheck.user_name}, Logged in Successfully.`,
    data: user_details,
  };
});

const registerUser = Exc(async (req, res) => {
  let { user_email, password, user_name, user_type } = req.body;
  user_email = user_email.toLowerCase()
  let findUser = await tblUser.findOne({
    where:{
      user_email: user_email
    }
  })
  if(findUser)throwError("User already registered",400)
  const hashedPassword = bcrypt.hashSync(password, 10);
  await tblUser.create({
    user_name,
    password: password,
    HashPassword: hashedPassword,
    user_type,
    user_email: user_email.toLowerCase(),
  });

  return {
    custom: true,
    status: 201,
    message: `User ${user_name} created successfully.`,
  };
});

const createJob = Exc(async (req, res) => {
    let {
      JobName,
      JobDescription,
      JobLocation,
      JobType,
      SalaryRange,
      JobExperience,
      JobResponsibilities,
      JobQualifications,
      EndDate
    } = req.body;
    // console.log(req.body,"__body")
    let { user_id } = req.decodedToken.data;
    if(JobResponsibilities.length <= 0 ){
        throwError("JobResponsibilities cannot be null",400)
    }
    if(JobQualifications.length <= 0 ){
        throwError("JobQualifications cannot be null",400)
    }
    const currentYear = new Date().getFullYear();
    const financialYear = currentYear.toString().slice(-2);   
    const prefix = "NDS";
    const latestJob = await tblJob.findOne({
      order: [["id", "DESC"]], 
    });
  
    const nextJobIdNumber =
      latestJob && latestJob.JobId.includes(`-${financialYear}-`)
        ? parseInt(latestJob.JobId.split('-')[2]) + 1
        : 1;
  
    const JobId = `${prefix}-${financialYear}-${nextJobIdNumber
      .toString()
      .padStart(3, "0")}`; 
  
    await tblJob.create({
      JobId, 
      JobName,
      JobDescription,
      JobLocation,
      JobType,
      SalaryRange,
      JobExperience,
      PostedBy: user_id,
      JobResponsibilities,
      JobQualifications,
      EndDate
    });
  
    return {
      custom: true,
      status: 201,
      message: `Job ${JobName} created successfully with JobId: ${JobId}.`,
    };
});
  
const updatePostedJob = Exc(async (req, res) => {
    let jobId = req.params.id;
    let job = await tblJob.findOne({ where: { id: jobId } });
    if (!job) throwError("Job not found", 404);

    let {
        JobName,
        JobDescription,
        JobLocation,
        JobType,
        SalaryRange,
        JobExperience,
        JobStatus,
        JobResponsibilities,
        JobQualifications,
        EndDate
    } = req.body;

    const updates = {};
    if (JobName && JobName !== job.JobName) updates.JobName = JobName;
    if (JobDescription && JobDescription !== job.JobDescription) updates.JobDescription = JobDescription;
    if (JobLocation && JobLocation !== job.JobLocation) updates.JobLocation = JobLocation;
    if (JobType && JobType !== job.JobType) updates.JobType = JobType;
    if (SalaryRange && SalaryRange !== job.SalaryRange) updates.SalaryRange = SalaryRange;
    if (JobExperience && JobExperience !== job.JobExperience) updates.JobExperience = JobExperience;
    if (JobResponsibilities && JSON.stringify(JobResponsibilities) !== JSON.stringify(job.JobResponsibilities)) {
        updates.JobResponsibilities = JobResponsibilities;
    }
    if (JobQualifications && JSON.stringify(JobQualifications) !== JSON.stringify(job.JobQualifications)) {
        updates.JobQualifications = JobQualifications;
    }
    if (EndDate && EndDate !== job.EndDate) updates.EndDate = EndDate;
    if (Object.keys(updates).length > 0 || (JobStatus && JobStatus !== job.JobStatus)) {
        if (JobStatus && JobStatus !== job.JobStatus) {
            updates.JobStatus = JobStatus;
        }

        await tblJob.update(updates, { where: { id: jobId } });

        return {
            custom: true,
            status: 200,
            message: "Job updated successfully",
            // updatedFields: updates
            };
    } else {
        return {
            custom: true,
            status:400,
            message:"No changes detected, job not updated"
        }
    }
});

const updateApplicationStatus = Exc(async (req, res) => {
  const jobId = req.params.id;
  let {Status,ApplicantId,ScheduledDate} = req.body;

  let applicationStatus = await tblApplication.findOne({
    where: {
      JobId: jobId,
      ApplicantId: ApplicantId
    },
    raw: true
  });

  if (!applicationStatus) {
    throwError('No Application found', 404); 
  }

  if (applicationStatus.Status === 'Rejected' && applicationStatus.ApplicantId ==ApplicantId ) {
    throwError('Application Already Rejected', 400);
  }
  if (Status !== applicationStatus.Status) {
    let updates = {}
    if (Status === "Scheduled" && ScheduledDate) {
      updates.ScheduledDate = ScheduledDate;
    }
    updates.Status = Status;
    await tblApplication.update( updates , { where: { JobId: jobId, ApplicantId:ApplicantId } });
    return res.status(200).json({
      custom: true,
      message: "Application status updated successfully",
    });
  } else {
    return res.status(200).json({
      custom: true,
      message: "No update found",
    });
  }
});

const getAppliedList = Exc(async(req,res)=>{
  const jobId = req.params.id;
  let attributes = [
    [sequelize.col("tblApplicant.id"), "id"], 
    [sequelize.col("tblApplicant.Name"), "Name"], 
    [sequelize.col("tblApplicant.Email"), "Email"],
    [sequelize.col("tblApplicant.PhoneNumber"), "PhoneNumber"],
    [sequelize.col("tblApplicant.ResumeName"), "ResumeName"],
    [sequelize.col("tblApplicant.ResumeSize"), "ResumeSize"],
    [sequelize.col("tblApplicant.ProfileLink"), "ProfileLink"],
    [sequelize.col("tblApplication.Status"), "Status"],
    [sequelize.col("tblApplication.ApplicationDate"), "ApplicationDate"],
    [sequelize.col("tblApplication.CoverLetter"), "CoverLetter"],
    [sequelize.col("tblApplication.ScheduledDate"), "ScheduledDate"],
  ];
  const appliedList = await tblApplication.findAll({
    where:{
      JobId : jobId
    },
    include:[{
      model:tblApplicant,
      attributes:[]
      
    }],
    attributes: attributes,
    raw:true
  })
  return{
    custom:true,
    status:200,
    message: "Applicant List",
    data:appliedList
  }
})
// const getDashboardData = Exc(async (req, res) => {

//   const dashboardData = await tblApplication.findAll({
//     attributes: [
//       // Total applicant count
//       [sequelize.fn('COUNT', sequelize.col('id')), 'totalApplicants'],
      
//       // Status count
//       'Status',
//       [sequelize.fn('COUNT', sequelize.col('Status')), 'statusCount'],
      
//       // Month-wise count
//       [sequelize.fn('DATE_TRUNC', 'month', sequelize.col('createdAt')), 'month'],
//       [sequelize.fn('COUNT', sequelize.col('id')), 'monthlyCount']
//     ],
//     group: [
//       'Status',
//       sequelize.fn('DATE_TRUNC', 'month', sequelize.col('createdAt'))
//     ],
//     raw: true
//   });

//   return {
//     custom: true,
//     status: 200,
//     data: dashboardData
//   };
// });

const getDashboardData = Exc(async (req, res) => {

  let today = new Date().toISOString().split('T')[0]; 

  const totalCounts = await tblApplication.findAll({
    attributes: [
        [fn("COUNT", col("id")), "totalCount"], 
        "Status",
        [
          fn("COUNT", literal(`CASE WHEN "Status" = 'Scheduled' AND "ScheduledDate" >= '${today}' THEN 1 ELSE NULL END`)),
          "ScheduledInterviewCount"
      ]
    ],
    group: ["Status"],
    raw: true,
});
  const statusCounts = {
    totalApplied: 0,
    totalRejected: 0,
    totalViewed: 0,
    totalScheduled: 0,
    flaggedApplicants: [], 
  };

  for (const status of totalCounts) {
    if (status.Status === 'Rejected') {
      statusCounts.totalRejected = parseInt(status.totalCount, 10);
    } else if (status.Status === 'Viewed') {
      statusCounts.totalViewed = parseInt(status.totalCount, 10);
    }
    statusCounts.totalApplied += parseInt(status.totalCount, 10);

    if (status.Status === 'Scheduled') {
      statusCounts.totalScheduled = +status.ScheduledInterviewCount
      let attributes = [
        "ScheduledDate",
        "ApplicantId",
        [sequelize.col("tblApplicant.Name"), "Name"],
        [sequelize.col("tblApplicant.Email"), "Email"],
        [sequelize.col("tblApplicant.PhoneNumber"), "PhoneNumber"],
        [sequelize.col("tblJob.JobId"), "JobId"],
        [sequelize.col("tblJob.JobName"), "JobName"],
      ];

      const scheduledDates = await tblApplication.findAll({
        where: {
          Status: 'Scheduled',
          ScheduledDate: today,
        },
        include: [
          {
            model: tblApplicant,
            attributes: [],
          },
          {
            model: tblJob,
            attributes: [],
          },
        ],
        attributes: attributes,
        raw: true,
      });

      statusCounts.flaggedApplicants = scheduledDates 
    }
  }
  const monthWiseData = await tblApplication.findAll({
    attributes: [
      [sequelize.fn('TO_CHAR', sequelize.col('createdAt'), 'FMMonth'), 'Month'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'Applied'],
    ],
   
    group: [sequelize.fn('TO_CHAR', sequelize.col('createdAt'), 'FMMonth')],
    raw: true,
  });
  const formattedMonthWiseData = monthWiseData.map((item) => ({
    Month: item.Month,
    Applied: parseInt(item.Applied, 10),
  }));

  return {
    custom: true,
    status: 200,
    data: {
      totalApplied: statusCounts.totalApplied,
      totalRejected: statusCounts.totalRejected,
      totalViewed: statusCounts.totalViewed,
      totalScheduled: statusCounts.totalScheduled,
      flaggedApplicants: statusCounts.flaggedApplicants,
      MonthWiseData: formattedMonthWiseData,
    },
  };
});


module.exports = { userLogin, registerUser ,createJob, updatePostedJob,updateApplicationStatus,getAppliedList,getDashboardData};