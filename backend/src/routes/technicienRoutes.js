const express = require('express');
const { body } = require('express-validator');
const technicienController = require('../controllers/technicienController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validate, geoPointValidation } = require('../middlewares/validate');

const router = express.Router();

router.use(authenticate, authorize('technicien'));

router.patch(
  '/me/position',
  validate([...geoPointValidation('position')]),
  technicienController.updatePosition
);

router.patch(
  '/me/disponibilite',
  validate([
    body('disponible')
      .isBoolean({ strict: true })
      .withMessage('Le champ disponible doit être un booléen'),
  ]),
  technicienController.updateDisponibilite
);

module.exports = router;
