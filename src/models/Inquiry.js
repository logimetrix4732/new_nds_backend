const Sequelize = require("sequelize");
const {sequelize} = require("../utils/dbConfig");

const tblInquiry = sequelize.define('tblInquiry', {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
    },
    Name: {
        type: Sequelize.STRING
    },
    Email:{
        type: Sequelize.STRING
    },
    Phone:{
        type: Sequelize.STRING
    },
    ProjectName:{
        type: Sequelize.STRING
    },
    Message:{
        type: Sequelize.TEXT
    },
} ,{
    timestamps: true,
    freezeTableName: true,
})

module.exports = tblInquiry