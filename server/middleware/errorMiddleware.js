const ErrorResponse = require("../utils/errorResponse");

const errorHandler = (err, req, res, next) => {
  let error = { ...err };

  error.message = err.message;

  // Log to console for dev
  if (process.env.NODE_ENV === "development") {
    console.error(err.stack);
  }

  // Mongoose bad ObjectId
  if (error.name === "CastError") {
    const message = `Resource not found. Invalid: ${error.path}`;
    error = new ErrorResponse(message, 404);
  }

  // Mongoose duplicate key
  if (error.code === 11000) {
    const message = `Duplicate field value entered: ${Object.keys(error.keyValue)[0]}`;
    error = new ErrorResponse(message, 409);
  }

  // Mongoose validation error
  if (error.name === "ValidationError") {
    const message = Object.values(error.errors)
      .map(val => val.message)
      .join(", ");
    error = new ErrorResponse(message, 400);
  }

  // JWT errors
  if (error.name === "JsonWebTokenError") {
    const message = "Invalid token. Please log in again.";
    error = new ErrorResponse(message, 401);
  }

  if (error.name === "TokenExpiredError") {
    const message = "Token expired. Please log in again.";
    error = new ErrorResponse(message, 401);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || "Server Error"
  });
};

const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "Resource not found" });
};

module.exports = { errorHandler, notFound };