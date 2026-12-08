const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');

// In-memory cache with 60-second TTL for doctor list
const doctorCache = new NodeCache({ stdTTL: 60 });
const DOCTORS_CACHE_KEY = 'doctors:all';

/**
 * GET /api/v1/doctors
 * Returns all clinic doctors. Serves from node-cache when warm (X-Cache: HIT),
 * otherwise queries MongoDB and caches the result (X-Cache: MISS).
 */
const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);

    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        data: cachedDoctors
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();

    doctorCache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      data: doctors
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Toggles (or sets) doctor availability and invalidates the doctors:all cache key.
 */
const updateDoctorAvailability = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.'
      });
    }

    if (typeof req.body?.isAvailable === 'boolean') {
      doctor.isAvailable = req.body.isAvailable;
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();

    // Invalidate cached doctor list so next GET returns fresh availability from MongoDB
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Doctor availability updated to ${doctor.isAvailable ? 'Available' : 'Unavailable'}.`,
      data: doctor
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDoctors,
  updateDoctorAvailability
};
