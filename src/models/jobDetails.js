const Sequelize = require("sequelize");
const {sequelize} = require("../utils/dbConfig");

const tblJob = sequelize.define('tblJob', {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
    },
    JobId: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,  
    },
    JobName: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    JobDescription: {
        type: Sequelize.TEXT,  
        allowNull: false,
    },
    JobResponsibilities:{
        type:Sequelize.JSONB,
        allowNull:false
    },
    JobQualifications:{
        type:Sequelize.JSONB,
        allowNull:false
    },
    JobLocation: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    JobType: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    SalaryRange: {
        type: Sequelize.STRING,
        allowNull: true,
    },
    JobExperience: {
        type: Sequelize.STRING,
        allowNull: true,
    },
    PostedBy: {
        type: Sequelize.INTEGER,
        references: {
            model: 'tblUser',
            key: 'id',
        },
        allowNull: false,
    },
    JobStatus:{
        type:Sequelize.STRING,
        allowNull: false,
        defaultValue:"Open"
    },
    EndDate:{
        type:Sequelize.DATEONLY,
        allowNull:false
    }
}, {
    timestamps: true,
    freezeTableName:true
});

module.exports = tblJob