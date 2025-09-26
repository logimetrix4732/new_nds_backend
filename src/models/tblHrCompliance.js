const Sequelize = require('sequelize');
const {sequelize} = require("../utils/dbConfig");

const tblHRCompliance = sequelize.define('tblHRCompliance', {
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
  thumbnail: {
    type: Sequelize.STRING, 
    allowNull: true
  },
  pdfFile: {
    type: Sequelize.STRING, 
    allowNull: false
  },
  description: {
    type: Sequelize.STRING, 
    allowNull: true
  },
  thumbnailName: {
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
  tableName: 'tblHRCompliance',
  timestamps: true,
});

module.exports = tblHRCompliance;