const Sequelize = require('sequelize');
const {sequelize} = require("../utils/dbConfig");

const tblPolicy = sequelize.define('tblPolicy', {
  id: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: Sequelize.STRING,
    allowNull: false
  },
    isActive: {
      type: Sequelize.BOOLEAN,
      defaultValue: true
    },
  pdfFile: {
    type: Sequelize.STRING,
    allowNull: true
  },
  pdfFileName: {
    type: Sequelize.STRING,
    allowNull: true
  },
  createdBy: {
    type: Sequelize.INTEGER,
    references: {
      model: 'tblUser',
      key: 'id'
    }
  }
}, {
  tableName: 'tblPolicy',
  timestamps: true // includes createdAt and updatedAt
});

module.exports = tblPolicy;
