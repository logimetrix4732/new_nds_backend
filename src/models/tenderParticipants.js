const Sequelize = require('sequelize');
const {sequelize} = require("../utils/dbConfig");
const bcrypt = require('bcryptjs');
const crypto = require('crypto'); // Make sure to require crypto

const tblTenderParticipant = sequelize.define('tblTenderParticipant', {
  id: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  companyName: {
    type: Sequelize.STRING,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  GSTnumber: {
    type: Sequelize.STRING(15),
    allowNull: true,
    unique: true,
    validate: {
      notEmpty: true,
      len: [15, 15]
    }
  },
  PanNumber: {
    type: Sequelize.STRING(10),
    allowNull: true,
    unique: true,
    validate: {
      notEmpty: true,
      len: [10, 10]
    }
  },
  isApproved :{
    type:Sequelize.BOOLEAN,
    defaultValue:false
  },
  emailId: {
    type: Sequelize.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
      notEmpty: true
    }
  },
  password: {
    type: Sequelize.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [6, 100]
    }
  },
  resetPasswordToken: {
    type: Sequelize.STRING,
    allowNull: true
  },
  resetPasswordExpires: {
    type: Sequelize.DATE,
    allowNull: true
  },
  tenderId: {
    type: Sequelize.INTEGER,
    references: {
      model: 'tblTender',
      key: 'id'
    },
    allowNull: false
  },
  // New fields for email verification
  isEmailVerified: {
    type: Sequelize.BOOLEAN,
    defaultValue: false
  },
  emailVerificationOTP: {
    type: Sequelize.STRING,
    allowNull: true
  },
  emailVerificationExpires: {
    type: Sequelize.DATE,
    allowNull: true
  }
}, {
  tableName: 'tblTenderParticipant',
  timestamps: true,
  hooks: {
    beforeCreate: async (participant) => {
      if (participant.password) {
        participant.password = await bcrypt.hash(participant.password, 12);
      }
    },
    beforeUpdate: async (participant) => {
      if (participant.changed('password')) {
        participant.password = await bcrypt.hash(participant.password, 12);
      }
    }
  }
});

// Instance method to check password
tblTenderParticipant.prototype.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate OTP for email verification
tblTenderParticipant.prototype.generateEmailVerificationOTP = function() {
  // Generate a 6-digit OTP
  const otp = crypto.randomInt(100000, 999999).toString();
  this.emailVerificationOTP = otp;
  
  // Set expiry to 10 minutes from now
  this.emailVerificationExpires = Date.now() + 10 * 60 * 1000;
  
  return otp;
};
module.exports = tblTenderParticipant;