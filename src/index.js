require("dotenv").config();
const express = require("express");
const { initializeDatabase, pool } = require("./config/database");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const countryRoutes = require("./routes/countryRoutes");
const statusRoutes = require("./routes/statusRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// Flag to track DB readiness
let dbReady = false;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS headers
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept"
  );
  next();
});

// Health check endpoint (always responds quickly)
app.get("/health", (req, res) => {
  res.json({ status: "ok", dbReady });
});

// Base route
app.get("/", (req, res) => {
  res.json({
    message: "Country Trivia API",
    version: "1.0.0",
    endpoints: {
      refresh: "POST /countries/refresh",
      countries: "GET /countries",
      country: "GET /countries/:name",
      deleteCountry: "DELETE /countries/:name",
      status: "GET /status",
      image: "GET /countries/image",
    },
  });
});

// Routes
app.use("/countries", countryRoutes);

// Status route handles DB readiness
app.use(
  "/status",
  (req, res, next) => {
    if (!dbReady) {
      return res.status(503).json({
        status: "error",
        message: "Database not ready. Try again shortly.",
      });
    }
    next();
  },
  statusRoutes
);

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

// Start server immediately
app.listen(PORT, () => {
  console.log("Server is running on port", PORT);
  console.log("Environment:", process.env.NODE_ENV || "development");
  console.log("API URL:", `http://localhost:${PORT}`);
  console.log("Starting database initialization in background...");
});

// Initialize database in background
initializeDatabase()
  .then(() => {
    dbReady = true;
    console.log("Database initialized successfully");
  })
  .catch((err) => {
    console.error("Database initialization error:", err);
  });

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

module.exports = app;
