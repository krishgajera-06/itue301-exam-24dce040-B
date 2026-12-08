require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');

// Register asynchronous EventEmitter listeners once at server startup
require('./listeners/reminderListener');

const app = express();

// Built-in & third-party middleware
app.use(cors({ exposedHeaders: ['X-Cache'] }));
app.use(express.json());

// Global request logger (must be registered before routes)
app.use(requestLogger);

// Health check route
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ success: true, message: 'MediSlot API is running.' });
});

// Versioned REST API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Global error handler (must be registered last, with 4 parameters)
app.use((err, req, res, next) => {
  // Map Mongoose validation errors to 400 with readable field messages
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', '),
      errors: messages
    });
  }

  // Map MongoDB duplicate key errors (e.g. duplicate email or appointmentNo) to 409
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `A record with this ${duplicateField} already exists.`
    });
  }

  // Map invalid MongoDB ObjectId (CastError) to 400
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}`
    });
  }

  // Fallback internal server error (never leak stack trace in API response)
  console.error('Unhandled server error:', err.message);
  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal server error.'
  });
});

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`MediSlot backend server running on http://localhost:${PORT}`);
  });
});
