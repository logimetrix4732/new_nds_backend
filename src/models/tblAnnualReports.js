const Sequelize = require("sequelize");
const { sequelize } = require("../utils/dbConfig");

const tblAnnualReport = sequelize.define(
  "tblAnnualReport",
  {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    year: {
      type: Sequelize.STRING,
      allowNull: false,
    },
    thumbnail: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    pdfHindi: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    pdfEnglish: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    pdfEnglishName: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    pdfHindiName: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    thumbnailName: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    isActive: {
      type: Sequelize.BOOLEAN,
      defaultValue: true,
    },
    createdBy: {
      type: Sequelize.INTEGER,
      references: {
        model: "tblUser",
        key: "id",
      },
    },
  },
  {
    tableName: "tblAnnualReport",
    timestamps: true,
  }
);

module.exports = tblAnnualReport;
