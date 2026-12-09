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

module.exports = {
  createIntervention,
  listInterventions,
  getInterventionById,
};
