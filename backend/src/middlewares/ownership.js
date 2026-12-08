const { Site, Intervention } = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Ensure the given site belongs to the user ID.
 */
function assertSiteOwnership(site, userId) {
  const ownerId = site.client?._id ? site.client._id.toString() : site.client?.toString();
  if (ownerId !== userId.toString()) {
    throw AppError.forbidden("Vous n'avez pas accès à ce site");
  }
}

/**
 * Ensure the user participates in the intervention (client owner or assigned technician).
 */
function assertInterventionParticipant(intervention, user) {
  const userId = user._id.toString();
  if (user.role === 'client') {
    const clientId = intervention.client?._id
      ? intervention.client._id.toString()
      : intervention.client?.toString();
    if (clientId !== userId) {
      throw AppError.forbidden("Vous n'avez pas accès à cette intervention");
    }
    return;
  }

  if (user.role === 'technicien') {
    const techId = intervention.technicien?._id
      ? intervention.technicien._id.toString()
      : intervention.technicien?.toString();
    if (!techId || techId !== userId) {
      throw AppError.forbidden("Cette intervention n'est pas affectée à votre compte");
    }
    return;
  }

  throw AppError.forbidden('Accès refusé');
}

/**
 * Load a Site by ID param and verify ownership by req.user.
 */
function loadOwnedSite(paramName = 'id') {
  return asyncHandler(async (req, res, next) => {
    const site = await Site.findById(req.params[paramName]);
    if (!site) {
      throw AppError.notFound('Site introuvable');
    }
    assertSiteOwnership(site, req.user._id);
    req.site = site;
    next();
  });
}

/**
 * Load an Intervention by ID param and verify participation by req.user.
 */
function loadParticipantIntervention(paramName = 'id') {
  return asyncHandler(async (req, res, next) => {
    const intervention = await Intervention.findById(req.params[paramName]);
    if (!intervention) {
      throw AppError.notFound('Intervention introuvable');
    }
    assertInterventionParticipant(intervention, req.user);
    req.intervention = intervention;
    next();
  });
}

module.exports = {
  assertSiteOwnership,
  assertInterventionParticipant,
  loadOwnedSite,
  loadParticipantIntervention,
};
