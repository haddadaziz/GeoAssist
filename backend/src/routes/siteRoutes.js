const express = require('express');
const { body } = require('express-validator');
const siteController = require('../controllers/siteController');
const { authenticate, authorize } = require('../middlewares/auth');
const { loadOwnedSite } = require('../middlewares/ownership');
const {
  validate,
  validateObjectIdParam,
  geoPointValidation,
} = require('../middlewares/validate');

const router = express.Router();

router.use(authenticate, authorize('client'));

router.get('/', siteController.listSites);

router.post(
  '/',
  validate([
    body('nom').isString().trim().isLength({ min: 2, max: 120 }).withMessage('Nom du site invalide'),
    body('adresse')
      .isString()
      .trim()
      .isLength({ min: 3, max: 250 })
      .withMessage('Adresse du site invalide'),
    body('secteur').isMongoId().withMessage('Identifiant secteur invalide'),
    ...geoPointValidation('location'),
  ]),
  siteController.createSite
);

router.patch(
  '/:id',
  validate([
    validateObjectIdParam('id'),
    body('nom')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage('Nom du site invalide'),
    body('adresse')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 3, max: 250 })
      .withMessage('Adresse du site invalide'),
    body('secteur').optional().isMongoId().withMessage('Identifiant secteur invalide'),
    body('location')
      .optional()
      .custom((value) => {
        if (!value || value.type !== 'Point' || !Array.isArray(value.coordinates) || value.coordinates.length !== 2) {
          throw new Error('Point GeoJSON invalide');
        }
        const [lon, lat] = value.coordinates;
        if (
          typeof lon !== 'number' ||
          typeof lat !== 'number' ||
          lon < -180 ||
          lon > 180 ||
          lat < -90 ||
          lat > 90
        ) {
          throw new Error('Coordonnées GeoJSON hors bornes');
        }
        return true;
      }),
  ]),
  loadOwnedSite('id'),
  siteController.updateSite
);

module.exports = router;
