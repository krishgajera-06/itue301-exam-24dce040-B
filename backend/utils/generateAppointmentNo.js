/**
 * Generates a unique appointment number using a prefix, timestamp, and 3 random digits.
 * Example: MS1796718421000482
 */
const generateAppointmentNo = () => {
  const timestamp = Date.now().toString();
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${timestamp}${randomDigits}`;
};

module.exports = generateAppointmentNo;
