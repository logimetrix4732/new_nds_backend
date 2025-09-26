const Sequelize = require("sequelize");
const {sequelize} = require("../utils/dbConfig");


const tblApplication = sequelize.define('tblApplication', {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
    },
    JobId: {
        type: Sequelize.INTEGER,
        references: {
            model: 'tblJob',
            key: 'id',
        },
        allowNull: false,
    },
    ApplicantId: {
        type: Sequelize.INTEGER,
        references: {
            model: 'tblApplicant',
            key: 'id',
        },
        allowNull: false,
    },
    Status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'Under Review',
    },
    ApplicationDate: {
        type: Sequelize.DATEONLY,
        allowNull: false,
        defaultValue: Sequelize.NOW,
    },
    ScheduledDate:{
        type:Sequelize.DATEONLY,
        allowNull:true
    },
    CoverLetter:{
        type: Sequelize.TEXT,
        allowNull: true,
    }
}, {
    timestamps: true,
    freezeTableName: true,
});

module.exports = tblApplication