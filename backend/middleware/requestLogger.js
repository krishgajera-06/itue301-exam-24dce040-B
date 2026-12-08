/**
 * Global request logger middleware.
 * Logs HTTP method, request path, final HTTP status code, and response time in ms.
 */
const requestLogger = (req, res, next) => {
  const startTime = Date.now();

  // Wait until the response finishes so res.statusCode reflects the final status
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${responseTime} ms`);
  });

  next();
};

module.exports = requestLogger;
