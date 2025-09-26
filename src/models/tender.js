const Sequelize = require("sequelize");
const { sequelize } = require("../utils/dbConfig");

const tblTender = sequelize.define(
  "tblTender",
  {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    tenderTitle: {
      type: Sequelize.STRING,
      allowNull: false,
    },
    referenceNo: {
      type: Sequelize.STRING,
      allowNull: false,
      unique: true,
    },
    description: {
      type: Sequelize.TEXT, // Using TEXT for longer descriptions
      allowNull: true,
    },
    startDate: {
      type: Sequelize.DATE,
      allowNull: true,
    },
    estimatedValues: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    location: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    preBidMeeting: {
      type: Sequelize.DATE,
      allowNull: true,
    },
    lastDateSubmission: {
      type: Sequelize.DATE,
      allowNull: true,
    },
    bidOpenning: {
      type: Sequelize.DATE,
      allowNull: true,
    },
    corrigendum: {
      type: Sequelize.ENUM("Active", "Inactive"),
      defaultValue: "Inactive",
      allowNull: false,
    },
    tenderCard: {
      type: Sequelize.ENUM("Active", "Inactive"),
      defaultValue: "Inactive",
      allowNull: false,
    },
    tenderFilePath: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    tenderFileName: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    CorrigendumFileName: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    CorrigendumFilePath: {
      type: Sequelize.STRING,
      allowNull: true, // Can be null if no corrigendum
    },
    // createdBy: {
    //   type: Sequelize.INTEGER,
    //   references: {
    //     model: 'tblUser',
    //     key: 'id'
    //   }
    // }
  },
  {
    tableName: "tblTender",
    timestamps: true, // includes createdAt and updatedAt
  }
);

module.exports = tblTender;
