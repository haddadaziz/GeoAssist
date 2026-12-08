const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Extract Bearer token from Authorization header.
 * @param {import('express').Request} req
 */
function extractBearerToken(req) {
  const header = req.headers?.authorization;
  if (!header || typeof header !== 'string') {
    return null;
  }
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return null;
  }
  return token.trim();
}

/**
 * Verify JWT and load the authenticated user into req.user.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw AppError.unauthorized('Authentification requise');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw AppError.unauthorized('Session invalide ou expirée');
  }

  const userId = payload?.sub || payload?.userId;
  if (!userId) {
    throw AppError.unauthorized('Jeton d’authentification invalide');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw AppError.unauthorized('Utilisateur associé introuvable');
  }

  req.user = user;
  next();
});

/**
 * Restrict route access to users matching one of the allowed roles.
 * @param {...string} roles
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Authentification requise'));
    }
    if (!roles.includes(req.user.role)) {
      return next(AppError.forbidden('Accès réservé à un autre rôle'));
    }
    return next();
  };
}

module.exports = {
  authenticate,
  authorize,
  extractBearerToken,
};
