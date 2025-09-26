const Sequelize = require("sequelize");
const {sequelize} = require("../utils/dbConfig");

const tblOrgServices = sequelize.define('tblOrgServices', {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
    },
    Title: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    Type: {
        type: Sequelize.ENUM("MILK PRODUCER ORGANISATION", "ANIMAL PRODUCTIVITY SERVICES"),
        allowNull: false,
    },
    states_data: {
        type: Sequelize.JSON,  // store array of objects [{ name, description, links:[{ title: string, url:string}] }]
        allowNull: true,
    },
}, {
    timestamps: true,
    freezeTableName: true,
});

module.exports = tblOrgServices;
