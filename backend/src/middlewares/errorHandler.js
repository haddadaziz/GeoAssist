/**
 * Handle unmatched API routes with a 404 error.
 */
function notFound(req, res, next) {
  const error = new Error(`Route introuvable : ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

/**
 * Global error handler middleware.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    error: {
      message: err.message || 'Erreur interne du serveur',
      status: statusCode,
    },
  });
}

module.exports = { notFound, errorHandler };
