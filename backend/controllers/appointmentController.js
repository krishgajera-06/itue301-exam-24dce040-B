const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const generateAppointmentNo = require('../utils/generateAppointmentNo');
const appointmentEvents = require('../events/appointmentEvents');

// Allowed forward-only status transitions for Doctor Panel
const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed'
};

/**
 * POST /api/v1/appointments
 * Books a new appointment for the logged-in patient.
 */
const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType } = req.body;
    const appointmentDate = req.normalizedDate;

    // 1. Verify doctor exists and is currently available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist.'
      });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: `${doctor.name} is currently unavailable for appointments.`
      });
    }

    // 2. Check for slot clash (cancelled appointments do not block a new booking)
    const existingAppointment = await Appointment.findOne({
      doctorId,
      date: appointmentDate,
      timeSlot,
      status: { $ne: 'cancelled' }
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor on this date.'
      });
    }

    // 3. Calculate fee on backend (ignore any fee sent by frontend)
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    // 4. Generate unique appointment number
    const appointmentNo = generateAppointmentNo();

    // 5. Save appointment to MongoDB
    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: appointmentDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked'
    });

    // 6. Emit asynchronous event for background SMS reminder (do not await)
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date.toISOString().split('T')[0],
      timeSlot: appointment.timeSlot
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      data: appointment
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/appointments/my
 * Lists all appointments belonging to the logged-in patient, newest first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      data: appointments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/appointments
 * Lists all clinic appointments for the Doctor Panel so doctors can manage visit progress.
 */
const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      data: appointments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels an appointment if the logged-in user is the owner and status is 'booked'.
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.'
      });
    }

    // Only the patient who booked the appointment can cancel it
    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel another patient\'s appointment.'
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel appointment because its current status is "${appointment.status}".`
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      data: appointment
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Advances an appointment strictly forward: booked -> checked-in -> in-consultation -> completed.
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.'
      });
    }

    const nextValidStatus = NEXT_STATUS_MAP[appointment.status];

    if (!nextValidStatus) {
      return res.status(400).json({
        success: false,
        message: `Appointment cannot transition further from "${appointment.status}".`
      });
    }

    // If the client specifies a target status, verify it matches the exact next valid step
    if (req.body && req.body.status && req.body.status !== nextValidStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid transition from "${appointment.status}" to "${req.body.status}". Next valid status is "${nextValidStatus}".`
      });
    }

    appointment.status = nextValidStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      message: `Appointment moved to "${nextValidStatus}".`,
      data: appointment
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus
};
