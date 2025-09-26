const Sequelize = require('sequelize');
const {sequelize} = require("../utils/dbConfig");

const tblTenderLog = sequelize.define('tblTenderLog', {
  id: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  email: {
    type: Sequelize.STRING,
    allowNull: false,
    validate: {
      isEmail: true,
      notEmpty: true
    }
  },
  status: {
 type: Sequelize.ENUM('CREATE', 'UPDATE', 'VIEW', 'DELETE', 'REGISTER', 'LOGIN', 'VERIFY', 'FORGOT_PASSWORD', 'RESET_PASSWORD', 'RESEND_OTP'),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  message: {
    type: Sequelize.STRING,
    allowNull: true,
  },
  tenderId: {
    type: Sequelize.INTEGER,
    allowNull: true,
    references: {
      model: 'tblTender',
      key: 'id'
    }
  },
  // Removed the custom timeStamp field since we're using Sequelize's built-in createdAt
}, {
  tableName: 'tblTenderLog',
  timestamps: true, // This automatically adds createdAt and updatedAt fields
  indexes: [
    {
      fields: ['email']
    },
    {
      fields: ['status']
    },
    {
      fields: ['createdAt'] // This refers to the auto-generated createdAt field
    },
    {
      fields: ['tenderId']
    }
  ]
});

module.exports = tblTenderLog;