const Sequelize = require("sequelize");
const {sequelize} = require("../utils/dbConfig");

const tblHomeStats = sequelize.define('tblHomeStats', {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
    },
    states_covered: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    district_served: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    villages_reached: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    associated_farmers: {
        type: Sequelize.STRING,
        allowNull: false,
    }
}, {
    timestamps: true,
    freezeTableName: true,
})

module.exports = tblHomeStats;