const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const AppError = require('../utils/AppError');

/**
 * Strip sensitive fields from a User document.
 */
function sanitizeUser(user) {
  return {
    id: user._id,
    nom: user.nom,
    email: user.email,
    role: user.role,
    disponible: Boolean(user.disponible),
    position: user.position || null,
    positionMiseAJourLe: user.positionMiseAJourLe || null,
  };
}

/**
 * Authenticate a user by email/password and issue a signed JWT.
 */
async function login({ email, motDePasse }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+motDePasse');

  if (!user) {
    throw AppError.unauthorized('Email ou mot de passe incorrect');
  }

  const isMatch = await bcrypt.compare(motDePasse, user.motDePasse);
  if (!isMatch) {
    throw AppError.unauthorized('Email ou mot de passe incorrect');
  }

  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  return {
    token,
    user: sanitizeUser(user),
  };
}

module.exports = {
  sanitizeUser,
  login,
};
