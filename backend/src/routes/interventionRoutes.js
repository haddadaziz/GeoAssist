const express = require('express');
const { body, query } = require('express-validator');
const interventionController = require('../controllers/interventionController');
const { STATUT_VALUES } = require('../models');
const { authenticate, authorize } = require('../middlewares/auth');
const { loadParticipantIntervention } = require('../middlewares/ownership');
const { validate, validateObjectIdParam } = require('../middlewares/validate');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  validate([
    query('statut')
      .optional({ values: 'falsy' })
      .isIn(STATUT_VALUES)
      .withMessage('Statut de filtre invalide'),
    query('secteur')
      .optional({ values: 'falsy' })
      .isMongoId()
      .withMessage('Secteur de filtre invalide'),
  ]),
  interventionController.listInterventions
);

router.post(
  '/',
  authorize('client'),
  validate([
    body('site').isMongoId().withMessage('Identifiant site invalide'),
    body('titre')
      .isString()
      .trim()
      .isLength({ min: 3, max: 150 })
      .withMessage('Le titre doit contenir entre 3 et 150 caractères'),
    body('description')
      .isString()
      .trim()
      .isLength({ min: 5, max: 2000 })
      .withMessage('La description doit contenir entre 5 et 2000 caractères'),
  ]),
  interventionController.createIntervention
);

router.get(
  '/:id',
  validate([validateObjectIdParam('id')]),
  loadParticipantIntervention('id'),
  interventionController.getInterventionById
);

module.exports = router;
