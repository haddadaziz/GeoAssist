const express = require('express');
const { getHealth } = require('../controllers/healthController');
const authRoutes = require('./authRoutes');
const secteurRoutes = require('./secteurRoutes');
const siteRoutes = require('./siteRoutes');
const interventionRoutes = require('./interventionRoutes');
const technicienRoutes = require('./technicienRoutes');
const statistiqueRoutes = require('./statistiqueRoutes');

const router = express.Router();

router.get('/health', getHealth);
router.use('/auth', authRoutes);
router.use('/secteurs', secteurRoutes);
router.use('/sites', siteRoutes);
router.use('/interventions', interventionRoutes);
router.use('/techniciens', technicienRoutes);
router.use('/statistiques', statistiqueRoutes);

module.exports = router;
