const { Site, Secteur, Intervention } = require('../models');
const AppError = require('../utils/AppError');

/**
 * List all sites owned by the given client, enriched with whether they have interventions.
 */
async function listClientSites(clientId) {
  const sites = await Site.find({ client: clientId })
    .populate('secteur', 'code nom actif')
    .sort({ createdAt: -1 });

  const siteIds = sites.map((s) => s._id);
  const usedSiteIds = siteIds.length
    ? await Intervention.distinct('site', { site: { $in: siteIds } })
    : [];
  const lockedSet = new Set(usedSiteIds.map((id) => id.toString()));

  return sites.map((site) => {
    const obj = site.toObject ? site.toObject() : { ...site };
    obj.verrouilleGeo = lockedSet.has(obj._id.toString());
    return obj;
  });
}

/**
 * Verify sector exists and is active.
 */
async function assertActiveSecteur(secteurId) {
  const secteur = await Secteur.findById(secteurId);
  if (!secteur || !secteur.actif) {
    throw AppError.badRequest('Secteur inexistant ou inactif');
  }
  return secteur;
}

/**
 * Create a new geolocated site owned by clientId.
 */
async function createSite(clientId, payload) {
  await assertActiveSecteur(payload.secteur);

  const site = await Site.create({
    nom: payload.nom,
    adresse: payload.adresse,
    secteur: payload.secteur,
    location: payload.location,
    client: clientId,
  });

  return Site.findById(site._id).populate('secteur', 'code nom actif');
}

/**
 * Update site fields; freeze location and secteur once an intervention exists on the site.
 */
async function updateSite(site, payload) {
  const wantsGeoChange = payload.location !== undefined;
  const wantsSecteurChange =
    payload.secteur !== undefined &&
    payload.secteur.toString() !== site.secteur.toString();

  if (wantsGeoChange || wantsSecteurChange) {
    const hasIntervention = await Intervention.exists({ site: site._id });
    if (hasIntervention) {
      throw AppError.conflict(
        'Le point géographique et le secteur sont figés après le premier signalement'
      );
    }
    if (wantsSecteurChange) {
      await assertActiveSecteur(payload.secteur);
      site.secteur = payload.secteur;
    }
    if (wantsGeoChange) {
      site.location = payload.location;
    }
  }

  if (payload.nom !== undefined) {
    site.nom = payload.nom;
  }
  if (payload.adresse !== undefined) {
    site.adresse = payload.adresse;
  }

  await site.save();
  return Site.findById(site._id).populate('secteur', 'code nom actif');
}

module.exports = {
  listClientSites,
  createSite,
  updateSite,
};
