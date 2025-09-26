const { Sequelize } = require("sequelize");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

// Path to the certificate file
const sslCertPath = path.join(process.env.CERTIFICATES_PATH);
const sslCert = fs.readFileSync(sslCertPath, "utf8");

// Create Sequelize instance
const sequelize = new Sequelize({
  dialect: "postgres",
  username: process.env.POSTGRES_USER,
  host: process.env.POSTGRES_HOST,
  database: process.env.POSTGRES_DB,
  password: process.env.POSTGRES_PASSWORD,
  port: Number(process.env.POSTGRES_PORT) || 5432,
  dialectOptions: {
    ssl: {
      ca: sslCert,
      rejectUnauthorized: false, // ⚠️ keep false only if needed
    },
  },
  logging: false, // Optional: enables SQL query logging
  pool: {
    max: 10, // Maximum number of connections in pool
    min: 0, // Minimum number of connections in pool
    acquire: 30000, // Maximum time (ms) to get a connection
    idle: 10000, // Maximum time (ms) a connection can be idle
  },
});

// Test the connection
async function TestConnection() {
  try {
    await sequelize.authenticate();
    console.log("Sequelize connection has been established successfully.");
  } catch (error) {
    console.error("Unable to connect to the database:", error);
  }
}

module.exports = {
  sequelize,
  TestConnection,
};
