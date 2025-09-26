const Sequelize = require("sequelize");
const {sequelize} = require("../utils/dbConfig");


const tblApplicant = sequelize.define('tblApplicant', {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
    },
    Name: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    Email: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
    },
    PhoneNumber: {
        type: Sequelize.STRING,
        allowNull: true,
    },
    Resume: {
        type: Sequelize.BLOB,
        allowNull: true,
    },
    ResumeSize:{
        type:Sequelize.INTEGER,
        allowNull:true
    },
    ResumeName:{
        type:Sequelize.STRING,
        allowNull:true
    },
    ProfileLink: {
        type: Sequelize.STRING,
        allowNull: true,
    },
}, {
    timestamps: true,
    freezeTableName:true
});

module.exports = tblApplicant