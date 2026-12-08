const mongoose = require('mongoose');

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30'
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required'],
      unique: true,
      trim: true
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient reference is required']
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor reference is required']
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required']
    },
    timeSlot: {
      type: String,
      enum: {
        values: ALLOWED_TIME_SLOTS,
        message: 'Time slot must be one of the allowed clinic slots (09:00 to 12:30)'
      },
      required: [true, 'Time slot is required']
    },
    visitType: {
      type: String,
      enum: {
        values: ['in-person', 'video'],
        message: 'Visit type must be either in-person or video'
      },
      default: 'in-person'
    },
    fee: {
      type: Number,
      min: [0, 'Fee cannot be negative']
    },
    status: {
      type: String,
      enum: {
        values: ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'],
        message: 'Invalid appointment status'
      },
      default: 'booked'
    }
  },
  {
    timestamps: true
  }
);

// Compound index 1: speeds up checking whether a doctor already has a booking at a date & timeSlot
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });

// Compound index 2: speeds up fetching a patient's appointments sorted newest first
appointmentSchema.index({ patientId: 1, date: -1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);

module.exports = Appointment;
module.exports.ALLOWED_TIME_SLOTS = ALLOWED_TIME_SLOTS;
