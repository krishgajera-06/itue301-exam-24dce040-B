const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS } = require('../models/Appointment');

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

/**
 * Normalizes a date input to midnight UTC (00:00:00.000Z)
 * so bookings on the same calendar day compare equal in MongoDB.
 */
const normalizeToMidnightUTC = (dateInput) => {
  if (!dateInput) {
    return null;
  }

  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const parsed = new Date(`${dateInput.trim()}T00:00:00.000Z`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

/**
 * Validates POST /api/v1/appointments request body BEFORE any database query runs.
 */
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

  // 1. Validate doctorId format without hitting MongoDB
  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid doctorId.'
    });
  }

  // 2. Validate appointment date and reject past dates
  const appointmentDate = normalizeToMidnightUTC(date);
  if (!appointmentDate) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid appointment date (YYYY-MM-DD).'
    });
  }

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  if (appointmentDate < todayUtc) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.'
    });
  }

  // 3. Validate allowed clinic time slot
  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid time slot. Allowed slots: ${ALLOWED_TIME_SLOTS.join(', ')}.`
    });
  }

  // 4. Validate visit type
  if (!ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: 'Visit type must be either in-person or video.'
    });
  }

  req.normalizedDate = appointmentDate;
  req.body.visitType = visitType;
  next();
};

module.exports = validateAppointment;
