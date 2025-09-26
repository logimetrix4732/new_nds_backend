const Sequelize = require("sequelize");
const {sequelize} = require("../utils/dbConfig");

const tblUser = sequelize.define('tblUser',{
    id:{
        type:Sequelize.INTEGER,
        primaryKey:true,
        autoIncrement:true,
        allowNull:false
    },
    user_type:{
        type: Sequelize.ENUM('Recruiter','Admin'),
        allowNull: false,
    },
    user_email:{
        type:Sequelize.STRING(112),
        allowNull:false
    },
    password:{
        type:Sequelize.STRING(1000),
        defaultValue:"password",
        allowNull:false
    },
    HashPassword:{
        type:Sequelize.STRING,
        allowNull:true
    },
    user_name:{
        type:Sequelize.STRING(255),
        allowNull:false
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
},{
    tableName:'tblUser',
    timestamps:false
})

module.exports = tblUser