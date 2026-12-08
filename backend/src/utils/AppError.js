/**
 * Operational HTTP error with status code and optional structured details.
 */
class AppError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = 'Requête invalide', details = null) {
    return new AppError(400, message, details);
  }

  static unauthorized(message = 'Authentification requise') {
    return new AppError(401, message);
  }

  static forbidden(message = 'Accès refusé') {
    return new AppError(403, message);
  }

  static notFound(message = 'Ressource introuvable') {
    return new AppError(404, message);
  }

  static conflict(message = 'Conflit sur la ressource', details = null) {
    return new AppError(409, message, details);
  }
}

module.exports = AppError;
