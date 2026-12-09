const express = require('express');
const { query } = require('express-validator');
const secteurController = require('../controllers/secteurController');
const { authenticate } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

router.get(
  '/',
  authenticate,
  validate([
    query('actif')
      .optional()
      .isIn(['true', 'false'])
      .withMessage('Le filtre actif doit valoir true ou false'),
  ]),
  secteurController.listSecteurs
);

module.exports = router;
