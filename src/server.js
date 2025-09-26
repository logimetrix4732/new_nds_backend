const { TestConnection } = require("./utils/dbConfig");
const express = require("express");
const routers = require("./routers/router");
const https = require("https");
const http = require("http");
const cookieParser = require("cookie-parser");
require("dotenv").config();
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();

// Public CORS Configuration
app.use(
  cors({
    origin: "*" || "http://localhost:5173", // Allow all origins
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"], // Allow all methods
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"], // Allow required headers
    credentials: true, // Allow credentials (cookies, authorization headers)
  })
);

app.use(express.json({ limit: "50mb" }));
app.use(cookieParser());
app.use(multer().any());

// Removing "/api" prefix
app.use((req, res, next) => {
  if (req.url.startsWith("/api")) {
    req.url = req.url.replace("/api", "");
  }
  next();
});
app.get("/", (req, res) => {
  res.send("Welcome to NDDB server");
});
app.get("/download/files/*", (req, res) => {
  try {
    const relativePath = req.params[0];
    const baseDir = path.join(__dirname, "../");
    const fullPath = path.join(baseDir, relativePath);

    // Security check: prevent directory traversal
    if (!fullPath.startsWith(baseDir)) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Check if file exists
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: "File not found" });
    }

    // Check if it's a file (not directory)
    const stats = fs.statSync(fullPath);
    if (!stats.isFile()) {
      return res.status(400).json({ error: "Not a file" });
    }

    // Get filename for download
    const filename = path.basename(fullPath);

    // Set download headers
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Length", stats.size);

    // Create read stream and pipe to response
    const fileStream = fs.createReadStream(fullPath);
    fileStream.pipe(res);

    // Handle stream errors
    fileStream.on("error", (error) => {
      console.error("File stream error:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Error reading file" });
      }
    });
  } catch (error) {
    console.error("Download error:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});
app.use("/files", express.static(path.join(__dirname, "../")));
app.use("/", routers);

const httpsOptions = {
  // key: fs.readFileSync('/etc/letsencrypt/live/edusaroj.com/privkey.pem'),
  // cert: fs.readFileSync('/etc/letsencrypt/live/edusaroj.com/cert.pem'),
};

const httpsServer = https.createServer(httpsOptions, app);
const httpServer = http.createServer(app);

// HTTP Server
httpServer.listen(process.env.HTTP_PORT, () => {
  console.log("HTTP server is running on port ", process.env.HTTP_PORT);
});
// scripts/test-connection.js

TestConnection();
