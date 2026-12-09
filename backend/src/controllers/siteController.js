const asyncHandler = require('../utils/asyncHandler');
const siteService = require('../services/siteService');

const listSites = asyncHandler(async (req, res) => {
  const sites = await siteService.listClientSites(req.user._id);
  res.status(200).json({ sites });
});

const createSite = asyncHandler(async (req, res) => {
  const site = await siteService.createSite(req.user._id, {
    nom: req.body.nom,
    adresse: req.body.adresse,
    secteur: req.body.secteur,
    location: req.body.location,
  });
  res.status(201).json({ site });
});

const updateSite = asyncHandler(async (req, res) => {
  const site = await siteService.updateSite(req.site, {
    nom: req.body.nom,
    adresse: req.body.adresse,
    secteur: req.body.secteur,
    location: req.body.location,
  });
  res.status(200).json({ site });
});

module.exports = {
  listSites,
  createSite,
  updateSite,
};
