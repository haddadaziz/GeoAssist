const express = require('express');
const { body, query } = require('express-validator');
const interventionController = require('../controllers/interventionController');
const { STATUTS, STATUT_VALUES } = require('../models');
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
  '/proches',
  authorize('technicien'),
  validate([
    query('rayonKm')
      .optional()
      .isFloat({ min: 0.1, max: 50 })
      .withMessage('Le rayonKm doit être compris entre 0,1 et 50 km'),
  ]),
  interventionController.getNearbyInterventions
);

router.get(
  '/:id',
  validate([validateObjectIdParam('id')]),
  loadParticipantIntervention('id'),
  interventionController.getInterventionById
);

router.patch(
  '/:id/prise-en-charge',
  authorize('technicien'),
  validate([
    validateObjectIdParam('id'),
    body('rayonKm')
      .optional()
      .isFloat({ min: 0.1, max: 50 })
      .withMessage('Le rayonKm doit être compris entre 0,1 et 50 km'),
  ]),
  interventionController.claimIntervention
);

router.patch(
  '/:id/statut',
  authorize('technicien'),
  validate([
    validateObjectIdParam('id'),
    body('statut')
      .isIn([STATUTS.EN_COURS, STATUTS.TERMINEE])
      .withMessage('Le nouveau statut doit être "En cours" ou "Terminée"'),
  ]),
  loadParticipantIntervention('id'),
  interventionController.updateStatus
);

router.post(
  '/:id/notes',
  validate([
    validateObjectIdParam('id'),
    body('texte')
      .isString()
      .trim()
      .isLength({ min: 1, max: 1000 })
      .withMessage('La note doit contenir entre 1 et 1000 caractères'),
  ]),
  loadParticipantIntervention('id'),
  interventionController.addNote
);

module.exports = router;
