const { User } = require('../models');
const { sanitizeUser } = require('./authService');
const AppError = require('../utils/AppError');

/**
 * Update the technician's GeoJSON position and timestamp atomically.
 */
async function updatePosition(technicienId, position) {
  const now = new Date();
  const updated = await User.findByIdAndUpdate(
    technicienId,
    {
      $set: {
        position,
        positionMiseAJourLe: now,
      },
    },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw AppError.notFound('Technicien introuvable');
  }

  return sanitizeUser(updated);
}

/**
 * Update the technician's availability flag.
 */
async function updateDisponibilite(technicienId, disponible) {
  const updated = await User.findByIdAndUpdate(
    technicienId,
    { $set: { disponible: Boolean(disponible) } },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw AppError.notFound('Technicien introuvable');
  }

  return sanitizeUser(updated);
}

module.exports = {
  updatePosition,
  updateDisponibilite,
};
