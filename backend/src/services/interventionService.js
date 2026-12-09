const { Site, Intervention, STATUTS } = require('../models');
const { assertSiteOwnership } = require('../middlewares/ownership');
const { haversineDistanceKm } = require('../utils/geo');
const AppError = require('../utils/AppError');

const MAX_PROXIMITY_RESULTS = 5;
const MIN_RADIUS_KM = 0.1;
const MAX_RADIUS_KM = 50;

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

/**
 * Ensure a technician is eligible to search or claim interventions:
 * must be available, have a recorded GeoJSON position, and have no active mission.
 */
async function assertTechnicianEligible(user) {
  if (!user.disponible) {
    throw AppError.conflict('Vous devez être disponible pour accéder aux demandes proches');
  }
  if (!user.position || !Array.isArray(user.position.coordinates) || user.position.coordinates.length !== 2) {
    throw AppError.badRequest("Veuillez d'abord enregistrer votre position");
  }
  const activeMission = await Intervention.exists({
    technicien: user._id,
    statut: { $in: [STATUTS.AFFECTEE, STATUTS.EN_COURS] },
  });
  if (activeMission) {
    throw AppError.conflict('Vous avez déjà une mission active');
  }
}

/**
 * Build the MongoDB $geoNear aggregation pipeline for nearby open interventions.
 */
function buildProximityPipeline(position, rayonKm) {
  return [
    {
      $geoNear: {
        near: {
          type: 'Point',
          coordinates: [...position.coordinates],
        },
        distanceField: 'distanceMetres',
        maxDistance: rayonKm * 1000,
        spherical: true,
        query: {
          statut: STATUTS.A_PRENDRE_EN_CHARGE,
        },
      },
    },
    { $limit: MAX_PROXIMITY_RESULTS },
    {
      $lookup: {
        from: 'sites',
        localField: 'site',
        foreignField: '_id',
        as: 'siteDoc',
      },
    },
    { $unwind: '$siteDoc' },
    {
      $lookup: {
        from: 'secteurs',
        localField: 'secteur',
        foreignField: '_id',
        as: 'secteurDoc',
      },
    },
    { $unwind: '$secteurDoc' },
    {
      $project: {
        _id: 0,
        id: '$_id',
        titre: 1,
        nomDuSite: '$siteDoc.nom',
        secteur: {
          id: '$secteurDoc._id',
          code: '$secteurDoc.code',
          nom: '$secteurDoc.nom',
        },
        distanceKm: {
          $round: [{ $divide: ['$distanceMetres', 1000] }, 3],
        },
        location: 1,
      },
    },
  ];
}

/**
 * Find up to 5 open interventions within rayonKm sorted by ascending distance.
 */
async function findNearbyInterventions(user, rayonKm) {
  if (typeof rayonKm !== 'number' || Number.isNaN(rayonKm) || rayonKm < MIN_RADIUS_KM || rayonKm > MAX_RADIUS_KM) {
    throw AppError.badRequest(`Le rayon doit être compris entre ${MIN_RADIUS_KM} et ${MAX_RADIUS_KM} km`);
  }

  await assertTechnicianEligible(user);

  const pipeline = buildProximityPipeline(user.position, rayonKm);
  return Intervention.aggregate(pipeline);
}

/**
 * Atomically claim an open intervention for an eligible technician within radius.
 */
async function claimIntervention(interventionId, user, rayonKm = MAX_RADIUS_KM) {
  if (typeof rayonKm !== 'number' || Number.isNaN(rayonKm) || rayonKm < MIN_RADIUS_KM || rayonKm > MAX_RADIUS_KM) {
    throw AppError.badRequest(`Le rayon doit être compris entre ${MIN_RADIUS_KM} et ${MAX_RADIUS_KM} km`);
  }

  await assertTechnicianEligible(user);

  const candidate = await Intervention.findById(interventionId);
  if (!candidate) {
    throw AppError.notFound('Intervention introuvable');
  }

  if (candidate.statut !== STATUTS.A_PRENDRE_EN_CHARGE || candidate.technicien) {
    throw AppError.conflict('Cette intervention a déjà été prise en charge');
  }

  const distanceKm = haversineDistanceKm(user.position.coordinates, candidate.location.coordinates);
  if (distanceKm > rayonKm) {
    throw AppError.conflict(
      `Intervention hors du rayon autorisé (${distanceKm.toFixed(2)} km > ${rayonKm} km)`
    );
  }

  const now = new Date();
  const updated = await Intervention.findOneAndUpdate(
    {
      _id: interventionId,
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      technicien: null,
    },
    {
      $set: {
        statut: STATUTS.AFFECTEE,
        technicien: user._id,
        affecteeLe: now,
      },
      $push: {
        historique: {
          statut: STATUTS.AFFECTEE,
          acteur: user._id,
          role: 'technicien',
          date: now,
          commentaire: 'Prise en charge par le technicien',
        },
      },
    },
    { new: true }
  );

  if (!updated) {
    throw AppError.conflict('Cette intervention a déjà été prise en charge');
  }

  return getInterventionDetail(updated._id);
}

const ALLOWED_STATUS_TRANSITIONS = {
  [STATUTS.AFFECTEE]: STATUTS.EN_COURS,
  [STATUTS.EN_COURS]: STATUTS.TERMINEE,
};

/**
 * Transition an assigned intervention's status (Affectée -> En cours -> Terminée).
 */
async function updateInterventionStatus(intervention, nextStatus, user) {
  const expectedNext = ALLOWED_STATUS_TRANSITIONS[intervention.statut];
  if (!expectedNext || expectedNext !== nextStatus) {
    throw AppError.conflict(
      `Transition de statut invalide : "${intervention.statut}" -> "${nextStatus}"`
    );
  }

  const now = new Date();
  const setFields = { statut: nextStatus };
  if (nextStatus === STATUTS.EN_COURS) {
    setFields.demarreeLe = now;
  } else if (nextStatus === STATUTS.TERMINEE) {
    setFields.clotureeLe = now;
  }

  const updated = await Intervention.findOneAndUpdate(
    {
      _id: intervention._id,
      technicien: user._id,
      statut: intervention.statut,
    },
    {
      $set: setFields,
      $push: {
        historique: {
          statut: nextStatus,
          acteur: user._id,
          role: user.role,
          date: now,
          commentaire:
            nextStatus === STATUTS.EN_COURS
              ? 'Intervention démarrée'
              : 'Intervention clôturée',
        },
      },
    },
    { new: true }
  );

  if (!updated) {
    throw AppError.conflict("Impossible de mettre à jour le statut de l'intervention");
  }

  return getInterventionDetail(updated._id);
}

/**
 * Append a journal note from a participating client or technician before closure.
 */
async function addInterventionNote(intervention, user, texte) {
  if (intervention.statut === STATUTS.TERMINEE) {
    throw AppError.conflict("Impossible d'ajouter une note après clôture de l'intervention");
  }

  const now = new Date();
  const updated = await Intervention.findOneAndUpdate(
    {
      _id: intervention._id,
      statut: { $ne: STATUTS.TERMINEE },
    },
    {
      $push: {
        notes: {
          texte,
          auteur: user._id,
          role: user.role,
          date: now,
        },
      },
    },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw AppError.conflict("Impossible d'ajouter une note après clôture de l'intervention");
  }

  return getInterventionDetail(updated._id);
}

module.exports = {
  createIntervention,
  listUserInterventions,
  getInterventionDetail,
  assertTechnicianEligible,
  buildProximityPipeline,
  findNearbyInterventions,
  claimIntervention,
  updateInterventionStatus,
  addInterventionNote,
};
