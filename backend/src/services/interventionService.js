const { Site, Intervention, STATUTS } = require('../models');
const { assertSiteOwnership } = require('../middlewares/ownership');
const AppError = require('../utils/AppError');

/**
 * Create a new intervention for a client's site in an active sector.
 * Copies site coordinates into intervention.location and initializes history.
 */
async function createIntervention(clientId, { siteId, titre, description }) {
  const site = await Site.findById(siteId).populate('secteur');
  if (!site) {
    throw AppError.notFound('Site introuvable');
  }

  assertSiteOwnership(site, clientId);

  if (!site.secteur || !site.secteur.actif) {
    throw AppError.badRequest('Impossible de signaler une panne sur un secteur inactif');
  }

  const now = new Date();
  const intervention = await Intervention.create({
    titre,
    description,
    site: site._id,
    secteur: site.secteur._id,
    client: clientId,
    location: {
      type: 'Point',
      coordinates: [...site.location.coordinates],
    },
    statut: STATUTS.A_PRENDRE_EN_CHARGE,
    historique: [
      {
        statut: STATUTS.A_PRENDRE_EN_CHARGE,
        acteur: clientId,
        role: 'client',
        date: now,
        commentaire: 'Signalement créé',
      },
    ],
  });

  return Intervention.findById(intervention._id)
    .populate('site', 'nom adresse location')
    .populate('secteur', 'code nom actif');
}

/**
 * List interventions scoped to the authenticated user's role with optional status & sector filters.
 */
async function listUserInterventions(user, filters = {}) {
  const query = {};
  if (user.role === 'client') {
    query.client = user._id;
  } else if (user.role === 'technicien') {
    query.technicien = user._id;
  }

  if (filters.statut) {
    query.statut = filters.statut;
  }
  if (filters.secteur) {
    query.secteur = filters.secteur;
  }

  return Intervention.find(query)
    .populate('site', 'nom adresse location')
    .populate('secteur', 'code nom actif')
    .populate('technicien', 'nom email')
    .populate('client', 'nom email')
    .sort({ createdAt: -1 });
}

/**
 * Hydrate full intervention detail for a verified participant.
 */
async function getInterventionDetail(interventionId) {
  return Intervention.findById(interventionId)
    .populate('site', 'nom adresse location')
    .populate('secteur', 'code nom actif')
    .populate('client', 'nom email')
    .populate('technicien', 'nom email')
    .populate('historique.acteur', 'nom role')
    .populate('notes.auteur', 'nom role');
}

module.exports = {
  createIntervention,
  listUserInterventions,
  getInterventionDetail,
};
