const EventEmitter = require('events');

/**
 * Custom EventEmitter class for MediSlot appointment lifecycle events.
 */
class AppointmentEvents extends EventEmitter {}

// Export one shared instance across the entire backend application
const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;
