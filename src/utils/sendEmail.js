const nodemailer = require('nodemailer');

// Create transporter
const transporter = nodemailer.createTransport({
  service: 'gmail', // or your email service
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});


const sendEmail = async ({ from, to, subject, html, text = null }) => {
  try {
    const mailOptions = {
      from: from || `"Tender Management System" ${process.env.EMAIL_USER}`,
      to: Array.isArray(to) ? to.join(', ') : to,
      subject: subject,
      html: html,
      ...(text && { text: text }) // Include text if provided
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.response);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Failed to send email');
  }
};


const generatePasswordResetTemplate = (participantName, resetURL) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #007bff; color: white; padding: 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 5px; }
        .button { 
          display: inline-block; 
          padding: 12px 24px; 
          background: #007bff; 
          color: white; 
          text-decoration: none; 
          border-radius: 4px; 
          margin: 20px 0; 
        }
        .footer { 
          margin-top: 20px; 
          padding: 20px; 
          background: #f1f1f1; 
          text-align: center; 
          font-size: 12px; 
          color: #666; 
        }
        .expiry-note { color: #ff4444; font-weight: bold; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Password Reset Request</h1>
        </div>
        
        <div class="content">
          <h2>Hello ${participantName},</h2>
          
          <p>You are receiving this email because you requested a password reset for your Tender Management System account.</p>
          
          <p>Please click the button below to reset your password:</p>
          
          <div style="text-align: center;">
            <a href="${resetURL}" class="button">Reset Password</a>
          </div>
          
          <p>Or copy and paste this link in your browser:</p>
          <p><a href="${resetURL}">${resetURL}</a></p>
          
          <p class="expiry-note">⚠️ This password reset link will expire in <strong>30 minutes</strong>.</p>
          
          <p>If you did not request this password reset, please ignore this email and your password will remain unchanged.</p>
        </div>
        
        <div class="footer">
          <p>This is an automated message from Tender Management System. Please do not reply to this email.</p>
          <p>© ${new Date().getFullYear()} Tender Management System. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};


// Email template for OTP verification
const generateOTPTemplate = (participantName, otp) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #007bff; color: white; padding: 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 5px; }
        .otp { 
          font-size: 24px; 
          font-weight: bold; 
          text-align: center; 
          margin: 20px 0; 
          padding: 15px; 
          background: #e9ecef; 
          border-radius: 5px; 
          letter-spacing: 5px;
        }
        .footer { 
          margin-top: 20px; 
          padding: 20px; 
          background: #f1f1f1; 
          text-align: center; 
          font-size: 12px; 
          color: #666; 
        }
        .warning { 
          color: #dc3545; 
          font-size: 14px; 
          margin-top: 10px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Email Verification</h1>
        </div>
        
        <div class="content">
          <h2>Dear ${participantName},</h2>
          
          <p>Thank you for registering with Tender Management System. To complete your registration, please verify your email address using the OTP below:</p>
          
          <div class="otp">${otp}</div>
          
          <p class="warning">This OTP will expire in 10 minutes. Please do not share this code with anyone.</p>
          
          <p>If you did not request this verification, please ignore this email.</p>
        </div>
        
        <div class="footer">
          <p>This is an automated message from Tender Management System.</p>
          <p>© ${new Date().getFullYear()} Tender Management System. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};




module.exports = {
  sendEmail,
  generatePasswordResetTemplate,
  generateOTPTemplate
};