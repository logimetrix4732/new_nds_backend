const { tblJob, tblApplicant, tblApplication } = require("../models");
const { throwError, Exc, isValidNo, isValidEmail, isValidPdf } = require("../validation/validation");
const nodemailer = require('nodemailer');
const path = require('path');
const jwt = require("jsonwebtoken");


const applyForJob = Exc(async (req, res) => {
  let JobId = req.params.id;
  let { Email, PhoneNumber, Name, CoverLetter, ProfileLink } = req.body;
  let file = req.files[0];
  if(!isValidNo(PhoneNumber))throwError('Enter a valid mobileno',400)
  if(!isValidEmail(Email))throwError('Enter a valid email',400)
  if(!isValidPdf(file.originalname))throwError("Please select a valid PDF file", 400)
  let job = await tblJob.findOne({ where: { id: JobId } });
  if (!job) throwError("Job not found", 404);
  let today = new Date().toISOString().split('T')[0]; 
  if (job.EndDate && job.EndDate < today) {
    throwError("Application closed for this job.",400 );
  }
  let applicant = await tblApplicant.findOne({ where: { Email } });
  if (!applicant) {
    applicant = await tblApplicant.create({
      Email,
      PhoneNumber,
      Name,
      ProfileLink,
      Resume: file.buffer,
      ResumeSize: file.size,
      ResumeName: file.originalname,
    });
  } else {
    let updates = {};
    if (Email && Email !== applicant.Email) updates.Email = Email;
    if (Name && Name !== applicant.Name) updates.Name = Name;
    if (ProfileLink && ProfileLink !== applicant.ProfileLink)
      updates.ProfileLink = ProfileLink;
    if (
      file &&
      file.ResumeName !== applicant.ResumeName &&
      file.size != applicant.ResumeSize
    ) {
      updates.ResumeName = file.ResumeName;
      updates.ResumeSize = file.size;
      updates.Resume = file.buffer;
    }
    if (Object.keys(updates).length > 0) {
      await tblApplicant.update(updates, { where: { id: JobId } });
    }
  }

  let existingApplication = await tblApplication.findOne({
    where: { JobId, ApplicantId: applicant.id },
  });

  if (existingApplication) {
    return res.status(400).json({
      message: "You have already applied for this job.",
    });
  }

  await tblApplication.create({
    JobId,
    ApplicantId: applicant.id,
    CoverLetter,
    ApplicationDate: new Date(),
    Status: "Applied",
  });
  let application = {
    Email : Email,
    Name : Name
  }
  await sendApplicationEmail(application,job)
  return {
    custom: true,
    status: 201,
    message: "Application submitted successfully.",
  };
});

const getApplicantDetails = Exc(async (req, res) => {
  let { PhoneNumber } = req.query;
  if (!PhoneNumber) {
    throwError("PhoneNumber is required", 400);
  }
  let applicant = await tblApplicant.findOne({
    where: { PhoneNumber: PhoneNumber },
    attributes: { exclude: ["Resume"] }
  });
  return {
    custom: true,
    status: 200,
    data: applicant,
  };
});

const applicationStatus = Exc(async (req, res) => {
    const { PhoneNumber, JobId } = req.query;
  
    if (!JobId) throwError("JobId is required", 400);
    if (!PhoneNumber) throwError("PhoneNumber is required", 400);
  
    const applicant = await tblApplicant.findOne({
      where: { PhoneNumber },
      raw: true,
    });
  
    if (!applicant) throwError("Applicant not found", 404);
  
    const job = await tblJob.findOne({
      where: { JobId: JobId }, 
      raw: true,
    });
  
    if (!job) throwError("Job not found", 404);
  
    const application = await tblApplication.findOne({
      where: { JobId: job.id, ApplicantId: applicant.id },
      attributes: ["Status", "ApplicationDate"],
      raw: true,
    });
  
    if (!application) throwError("Application not found", 404);
  
    return res.status(200).json({
      custom: true,
      status: 200,
      data: application,
    });
});

const sendApplicationEmail = async (applicant, job) => {
  const transporter = nodemailer.createTransport({
    host:  process.env.EMAIL_HOST,
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: false, 
    },
  });


const emailHTML = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link href="https://fonts.googleapis.com/css2?family=Dancing+Script&family=Open+Sans&family=Questrial&display=swap" rel="stylesheet">
        <link rel="stylesheet" href="https://use.fontawesome.com/releases/v5.3.1/css/all.css" integrity="sha384-mzrmE5qonljUremFsqc01SB46JvROS7bZs3IO2EmfFsd15uHvIt+Y8vEf7N7fWAU" crossorigin="anonymous">
        <style>
            body {
                background: #eaeaea;
                font-family: 'Open Sans', sans-serif;
                margin: 0;
                padding: 0;
            }
            .email-container {
                margin: 5% auto;
                width: 90%;
                max-width: 600px;
                background: #ffffff;
                border-radius: 10px;
                box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
                overflow: hidden;
            }
            .banner {
                background: #4784E6;
                color: white;
                text-align: center;
                padding: 2em 1em;
            }
            h1 {
                font-family: 'Questrial', sans-serif;
                font-size: 2.5em;
                margin: 0.5em 0;
            }
            h4 {
                font-size: 1.5em;
                margin: 0;
            }
            .email-content {
                padding: 1.5em;
                font-size: 1em;
                line-height: 1.6;
                color: #333333;
            }
            a {
                text-decoration: none;
                color: blue;
                font-weight: bold;
                display: inline-block;
                margin-top: 1em;
            }
            .email-content p {
                margin: 0.5em 0;
            }
            .sig {
                font-family: 'Dancing Script', cursive;
                font-size: 2em;
                margin-top: 1.5em;
            }
            footer {
                text-align: center;
                padding: 1em;
                font-size: 0.9em;
                color: #666666;
            }
            hr {
                margin: 1.5em 0;
                border: 0;
                height: 1px;
                background: #4784E6;
            }
                        
            .social-icons {
                display: inline-flex;
                justify-content: center;
                flex-wrap: wrap; 
                gap: 15px;
                padding: 5px 0;
                text-align: center;
            }

            .social-icons a {
                text-decoration: none;
                color: inherit;
                display: inline-block;
                margin: 0px 10px 0px 0px;
            }

            .social-icons img {
                width: 24px;
                height: 24px;
                border: none;
            }

            @media (max-width: 600px) {
                .social-icons {
                    gap: 10px;
                }
                .social-icons img {
                    width: 20px;
                    height: 20px;
                }
                .social-icons a {
                    margin: 0 5px;
                }
            }

            @media only screen and (max-width: 600px) {
                .banner {
                    padding: 1.5em;
                }
                h1 {
                    font-size: 2em;
                }
                h4 {
                    font-size: 1.2em;
                }
                .email-content {
                    padding: 1em;
                }
                .sig {
                    font-size: 1.5em;
                }
            }
        </style>
        </head>
        <body>
        <main>
            <div class="email-container">
                <div class="banner">
                    <h4>Application Confirmation!</h4>
                    <h1>We Follow <span>Your Dreams</span></h1>
                </div>
                <div class="email-content">
                    <p>Hi ${applicant.Name},</p>
                    <p>Thank you for applying for the position of <strong>${job.JobName}</strong> (Job ID: <strong>${job.JobId}</strong>).</p>
                    <p>We are thrilled to have you onboard and will review your application soon.</p>
                    <p>You can also track your status in the <a href="${process.env.frontendUrl}/careerDetail" target="_blank"><strong>Career section</strong></a> on our website.</p>
                    
                    <hr>
                    <p>Sincerely,</p>
                    <p class="sig">Logimetrix Team</p>
                    <p><em>Logimetrix Techsolutions Pvt.Ltd.</em></p>
                    <div class="social-icons">
                        <a href="${process.env.FACEBOOK}" target="_blank">
                            <img src="cid:facebook" alt="Facebook">
                        </a>
                        <a href="${process.env.TWITTER}" target="_blank">
                            <img src="cid:twitter" alt="Twitter">
                        </a>
                        <a href="${process.env.LINKEDIN}" target="_blank">
                            <img src="cid:linkedin" alt="LinkedIn">
                        </a>
                        <a href="${process.env.INSTAGRAM}" target="_blank">
                            <img src="cid:instagram" alt="Instagram">
                        </a>
                        <a href="${process.env.YOUTUBE}" target="_blank">
                            <img src="cid:youtube" alt="YouTube">
                        </a>
                    </div>
                </div>
            </div>

        </main>
        </body>
        </html>
`;
const iconsPath = path.join(__dirname, '..', 'icons');

  const mailOptions = {
    from: '"Logimetrix Career" <career@logimetrix.co.in>', 
    // from: 'career@logimetrix.co.in', 
    to: applicant.Email,
    subject: "Application Confirmation",
    html: emailHTML,
    attachments: [
        {
            filename: 'facebook.png',
            path: path.join(iconsPath, 'facebook.png'),
            cid: 'facebook'
        },
        {
            filename: 'twitter.png',
            path: path.join(iconsPath, 'x-twitter.png'),
            cid: 'twitter'
        },
        {
            filename: 'linkedin.png',
            path: path.join(iconsPath, 'linkedin.png'),
            cid: 'linkedin'
        },
        {
            filename: 'instagram.png',
            path: path.join(iconsPath, 'instagram.png'),
            cid: 'instagram'
        },
        {
            filename: 'youtube.png',
            path: path.join(iconsPath, 'youtube.png'),
            cid: 'youtube'
        }
    ]
  };

  try {
    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
          console.log("Error:", error);
        } else {
          console.log("Email sent:", info);
        }
      });
  } catch (error) {
    console.error("Failed to send email:", error);
    throw new Error("Failed to send confirmation email");
  }
};

const downloadResume = Exc(async (req, res) => {
  let applicantId = req.params.id;
  let {JobId} = req.query
  const accessToken = req.cookies.access_token || req.headers?.authorization?.split(" ")[1];
    if(accessToken){
      try {
        const decoded = await jwt.verify(accessToken, process.env.JWT_SECRET); 
        req.decodedToken = decoded; 
      } catch (err) {
        return res.status(401).send({ status: false, message: err.message });
      }
    }
      
  let applicantDetails = await tblApplicant.findOne({
    where: { id: applicantId },
    attributes: ["ResumeName", "Resume"]
  });
  if (!applicantDetails) {
    throwError("No Applicant Found", 404);
  }

  if (applicantDetails && accessToken) {
    const application = await tblApplication.findOne({
      where: { ApplicantId: applicantId ,JobId:JobId},
      attributes: ['Status'],
      raw:true
    });
    if (application && application.Status === "Applied" && req.decodedToken.data.user_type === "Recruiter") {
      await tblApplication.update(
        { Status: "Viewed" },
        { where: { ApplicantId: applicantId ,JobId:JobId} }
      );
    }
  }

  const { ResumeName, Resume } = applicantDetails;

  if (!Resume) {
    throwError("No Resume found for this applicant", 404);
  }

  res.setHeader('Content-Disposition', `attachment; filename=${ResumeName}`);
  res.setHeader('Content-Type', 'application/pdf'); 
  res.send(Resume);
});

let applicant = {
  Name:"Aman Kumar",
  Email:"logimetrix13@gmail.com",
  // Email:"amankr@logimetrix.co.in",
}
let job = {
  JobId : "LTS-25-001",
  JobName:"Backend Developer"
}
// sendApplicationEmail(applicant,job)


module.exports = { applyForJob, getApplicantDetails,applicationStatus,downloadResume };