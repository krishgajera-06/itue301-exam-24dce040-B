const appointmentEvents = require('../events/appointmentEvents');

/**
 * Helper to wait asynchronously without blocking the Node.js event loop.
 */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Registers the listener for 'appointment-booked' events.
 * Simulates sending an SMS reminder with a 2-second delay in the background.
 */
appointmentEvents.on('appointment-booked', async (appointmentInfo) => {
  try {
    const startTimestamp = new Date().toISOString();
    console.log(
      `[REMINDER] start - ${startTimestamp} | Appointment: ${appointmentInfo.appointmentNo}, Doctor: ${appointmentInfo.doctorName}, Date: ${appointmentInfo.date}, Time: ${appointmentInfo.timeSlot}`
    );

    // Simulate a 2-second SMS gateway network call
    await wait(2000);

    const doneTimestamp = new Date().toISOString();
    console.log(
      `[REMINDER] done - ${doneTimestamp} | SMS reminder sent for ${appointmentInfo.appointmentNo}`
    );
  } catch (error) {
    // Always catch errors inside event listeners so the server never crashes
    console.error(`[REMINDER] error - ${new Date().toISOString()} | ${error.message}`);
  }
});
