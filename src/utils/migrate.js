
const { sequelize } = require("../models/index");




async function syncTables() {
sequelize
  .sync({ alter: true })
  .then(() => {
    console.log('Sequelize models synced with the database');
  })
  .catch((err) => console.log("Error from Sequelize sync:", err));

}

syncTables();