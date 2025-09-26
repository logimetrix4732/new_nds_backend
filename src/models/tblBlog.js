const Sequelize = require("sequelize");
const {sequelize} = require("../utils/dbConfig");

const tblBlog = sequelize.define(
  "tblBlog",
  {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    Title: { 
      type: Sequelize.STRING, 
      allowNull: false 
    },
    Content: {
       type: Sequelize.TEXT,
       allowNull: false
    },
    ImagePath: { 
      type: Sequelize.STRING, 
      allowNull: true
    },
    AuthorName:{
      type: Sequelize.STRING,
      allowNull:false
    },
    AuthorEmail:{
      type: Sequelize.STRING,
      allowNull:false
    },
    Category:{
      type: Sequelize.STRING,
      allowNull:true
    },
    Status: {
      type: Sequelize.ENUM("Pending", "Approved", "Rejected"),
      defaultValue: "Pending",
    },
    StatusBy:  {
          type: Sequelize.INTEGER,
          references: {
              model: 'tblUser',
              key: 'id',
          },
          allowNull: true,
      },
  },
  {
    timestamps: true,
  }
);

module.exports = tblBlog;