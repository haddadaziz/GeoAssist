const express = require('express');
const { query } = require('express-validator');
const statistiqueController = require('../controllers/statistiqueController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

router.use(authenticate, authorize('client'));

router.get(
  '/secteurs',
  validate([
    query('dateDebut')
      .optional({ values: 'falsy' })
      .isISO8601()
      .withMessage('dateDebut doit être une date ISO valide'),
    query('dateFin')
      .optional({ values: 'falsy' })
      .isISO8601()
      .withMessage('dateFin doit être une date ISO valide'),
  ]),
  statistiqueController.getStatsBySector
);

module.exports = router;
