const nodemailer = require("nodemailer");
const cron = require("node-cron");
const {tblApplicant,tblApplication,sequelize, tblJob, tblInquiry} = require("../models/index");
const { Exc, isValidNo, throwError } = require("../validation/validation");
const { Op } = require("sequelize");
require("dotenv").config();


const transporter = nodemailer.createTransport({
host:  process.env.EMAIL_HOST,
port: 465,
secure: true,
auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
},
tls: {
    rejectUnauthorized: true, 
},
});

const sendHRReport = async() => {
    let yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1); 
    yesterday = yesterday.toISOString().split("T")[0];
    let attributes = [
        [sequelize.col("tblApplicant.Name"), "Name"],
        [sequelize.col("tblApplicant.Email"), "Email"],
        [sequelize.col("tblApplicant.PhoneNumber"), "PhoneNumber"],
        [sequelize.col("tblApplicant.createdAt"), "createdAt"],
        [sequelize.col("tblJob.JobId"), "JobId"],
        [sequelize.col("tblJob.JobName"), "JobName"],
      ];
    let FindApplicant = await tblApplication.findAll({
        where: {
            ApplicationDate: yesterday,
        },
        include:[
            {
                model:tblApplicant,
                attributes:[]
            },
            {
                model: tblJob,
                attributes: [],
            },
        ],
        attributes:attributes,
        order: [['createdAt', 'ASC']],
        raw:true
    });
    if(FindApplicant.length <= 0 ){
        console.log("No applicant found");
        return;
    }
    let emailContent = `
    <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd;">
        <h2 style="color: #007bff;">📋 Daily Job Applicants Report</h2>
        <p style="font-size: 16px; color: #333;">
            Below is the list of candidates who applied on: <strong>${yesterday}</strong>
        </p>
          <p style="font-size: 16px; color: #333;">
        You can view more details and manage applications by logging in <a href="${process.env.frontendUrl}/adminlogin" style="color: #007bff; text-decoration: none;">here</a>.
        </p>

        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
            <tr style="background-color: #007bff; color: white; text-align: left;">
                <th style="padding: 10px; border: 1px solid #ddd;">Name</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Email</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Phone</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Job ID</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Job Role</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Time</th>
            </tr>`;

        FindApplicant.forEach((applicant) => {
            emailContent += `
                    <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;">${applicant.Name}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${applicant.Email}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${applicant.PhoneNumber}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${applicant.JobId}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${applicant.JobName}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;"> ${new Date(applicant.createdAt).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit', hour12: false })}</td>
                    </tr>`;
        });

        emailContent += `</table>

                <p style="font-size: 14px; color: #555; margin-top: 20px;">
                    Please review the applications and proceed accordingly.
                </p>

                <p style="font-size: 14px; font-weight: bold; color: #333;">
                    Best Regards,<br>
                    HR System<br>
                    <span style="color: #007bff;">Logimetrix Techsolutions Pvt. Ltd.</span>
                </p>
            </div>
        `;

    const mailOptions = {
    from:`"Logimetrix Job Applicant" ${process.env.EMAIL_USER}`,

      to: process.env.HR_EMAIL, 
      subject: "Daily Job Applicants Report",
      html: emailContent,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.log("Error sending HR email:", error);
      } else {
        console.log("HR email sent successfully:", info.response);
      }
    });

};
const contactUsinquiry = Exc(async(req,res)=>{
    const {Name,Email,Phone,ProjectName,Message} = req.body;
    // if (!isValidNo(Phone)) throwError("Please enter a valid phone number.", 400);

    await tblInquiry.create({
        Name,Email,Phone,ProjectName,Message
    })

    let emailContent = `
    <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd;">
        <h2 style="color: #007bff;">🔍 Inquiry From Website</h2>
        <p style="font-size: 16px; color: #333;">Dear HR Team,</p>
        <p style="font-size: 14px; color: #555;">
            A new inquiry has been submitted. Below are the details:
        </p>
        
        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
            <tr style="background-color: #007bff; color: white; text-align: left;">
                <th style="padding: 10px; border: 1px solid #ddd;">Name</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Email</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Phone</th>
            </tr>
            <tr>
                <td style="padding: 10px; border: 1px solid #ddd;">${Name}</td>
                <td style="padding: 10px; border: 1px solid #ddd;">${Email}</td>
                <td style="padding: 10px; border: 1px solid #ddd;">${Phone}</td>
            </tr>
        </table>
        
        <p style="font-size: 14px; color: #555; margin-top: 20px;">
            Message : ${Message}
        </p>

        <p style="font-size: 14px; font-weight: bold; color: #333;">
            Best Regards,<br>
            Contact Us<br>
            <span style="color: #007bff;">Logimetrix Techsolutions Pvt. Ltd.</span>
        </p>
    </div>
`;

    const mailOptions = {
      from:`"Logimetrix Inquiry" ${process.env.EMAIL_USER}`,
      to: process.env.HR_EMAIL, 
      subject: "Inquiry From Website",
      html: emailContent,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.log("Error sending HR email:", error);
      } else {
        console.log("HR email sent successfully:", info.response);
        return {
            custom: true,
            status: 200,
            message: "Request submited successfully.",
          };
      }
    });

})

const updateStatusOfJob = async () => {
    const today = new Date();

    await tblJob.update(
        { JobStatus: "Closed" },
        {
            where: {
                EndDate: { [Op.lt]: today },
                JobStatus: "Open",
            },
        }
    );

   console.log({ message: "Job statuses updated successfully." });
};


cron.schedule("30 09 * * *", () => {
    console.log("Sending daily HR report...");
    sendHRReport();
}, {
  scheduled: true,
  timezone: "Asia/Kolkata", 
});

cron.schedule("00 01 * * *",()=>{
    console.log("Updating Status of Job..");
    updateStatusOfJob();
},{
    scheduled: true,
    timezone: "Asia/Kolkata", 
})

module.exports = {contactUsinquiry}