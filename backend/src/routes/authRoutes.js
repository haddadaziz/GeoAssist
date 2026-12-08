const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

router.post(
  '/login',
  validate([
    body('email').isEmail().withMessage('Adresse email invalide'),
    body('motDePasse').isString().notEmpty().withMessage('Mot de passe requis'),
  ]),
  authController.login
);

router.get('/me', authenticate, authController.getMe);

module.exports = router;
