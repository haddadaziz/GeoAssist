const asyncHandler = require('../utils/asyncHandler');
const interventionService = require('../services/interventionService');

const createIntervention = asyncHandler(async (req, res) => {
  const intervention = await interventionService.createIntervention(req.user._id, {
    siteId: req.body.site,
    titre: req.body.titre,
    description: req.body.description,
  });
  res.status(201).json({ intervention });
});

const listInterventions = asyncHandler(async (req, res) => {
  const interventions = await interventionService.listUserInterventions(req.user, {
    statut: req.query.statut,
    secteur: req.query.secteur,
  });
  res.status(200).json({ interventions });
});

const getInterventionById = asyncHandler(async (req, res) => {
  const intervention = await interventionService.getInterventionDetail(req.intervention._id);
  res.status(200).json({ intervention });
});

const getNearbyInterventions = asyncHandler(async (req, res) => {
  const rayonKm = req.query.rayonKm !== undefined ? Number(req.query.rayonKm) : 10;
  const interventions = await interventionService.findNearbyInterventions(req.user, rayonKm);
  res.status(200).json({ interventions, rayonKm });
});

const claimIntervention = asyncHandler(async (req, res) => {
  const rayonKm =
    req.body?.rayonKm !== undefined
      ? Number(req.body.rayonKm)
      : req.query?.rayonKm !== undefined
      ? Number(req.query.rayonKm)
      : 50;
  const intervention = await interventionService.claimIntervention(
    req.params.id,
    req.user,
    rayonKm
  );
  res.status(200).json({ intervention });
});

const updateStatus = asyncHandler(async (req, res) => {
  const intervention = await interventionService.updateInterventionStatus(
    req.intervention,
    req.body.statut,
    req.user
  );
  res.status(200).json({ intervention });
});

const addNote = asyncHandler(async (req, res) => {
  const intervention = await interventionService.addInterventionNote(
    req.intervention,
    req.user,
    req.body.texte
  );
  res.status(201).json({ intervention });
});

module.exports = {
  createIntervention,
  listInterventions,
  getInterventionById,
  getNearbyInterventions,
  claimIntervention,
  updateStatus,
  addNote,
};
