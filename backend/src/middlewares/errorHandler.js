const AppError = require('../utils/AppError');

/**
 * Forward unmatched routes as a 404 AppError.
 */
function notFound(req, res, next) {
  next(AppError.notFound(`Route introuvable : ${req.originalUrl}`));
}

/**
 * Normalize Mongoose, JWT, and operational errors into consistent HTTP JSON responses.
 */
function normalizeError(err) {
  if (err instanceof AppError) {
    return err;
  }

  if (err?.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return AppError.badRequest('Erreur de validation des données', details);
  }

  if (err?.name === 'CastError') {
    return AppError.badRequest(`Identifiant invalide pour le champ "${err.path}"`);
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const label = fields.length ? ` (${fields.join(', ')})` : '';
    return AppError.conflict(`Ressource déjà existante${label}`);
  }

  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    return AppError.unauthorized('Session invalide ou expirée');
  }

  return new AppError(err?.statusCode || 500, err?.message || 'Erreur interne du serveur');
}

/**
 * Global Express error handling middleware.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const normalized = normalizeError(err);
  const payload = {
    error: {
      message: normalized.message,
      status: normalized.statusCode,
    },
  };

  if (normalized.details) {
    payload.error.details = normalized.details;
  }

  res.status(normalized.statusCode).json(payload);
}

module.exports = { notFound, errorHandler, normalizeError };
