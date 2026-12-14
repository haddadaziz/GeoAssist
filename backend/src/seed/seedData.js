const bcrypt = require('bcryptjs');
const { User, Secteur, Site, Intervention, STATUTS } = require('../models');

async function seedDatabase({ clearExisting = true } = {}) {
  if (clearExisting) {
    await Promise.all([
      Intervention.deleteMany({}),
      Site.deleteMany({}),
      Secteur.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const clientHash = await bcrypt.hash('Client123!', 10);
  const techHash = await bcrypt.hash('Tech123!', 10);

  const now = new Date();
  const minutesAgo = (mins) => new Date(now.getTime() - mins * 60000);

  const [client1, client2, tech1, tech2] = await User.create([
    {
      nom: 'Alice Martin (Client)',
      email: 'client1@geoassist.fr',
      motDePasse: clientHash,
      role: 'client',
    },
    {
      nom: 'Bruno Bernard (Client)',
      email: 'client2@geoassist.fr',
      motDePasse: clientHash,
      role: 'client',
    },
    {
      nom: 'Karim Dupont (Technicien)',
      email: 'tech1@geoassist.fr',
      motDePasse: techHash,
      role: 'technicien',
      disponible: true,
      position: { type: 'Point', coordinates: [-6.8365, 34.0209] },
      positionMiseAJourLe: now,
    },
    {
      nom: 'Sonia Laurent (Technicien)',
      email: 'tech2@geoassist.fr',
      motDePasse: techHash,
      role: 'technicien',
      disponible: false,
      position: { type: 'Point', coordinates: [-7.9811, 31.6295] },
      positionMiseAJourLe: now,
    },
  ]);

  const [secteurNord, secteurSud, secteurInactif] = await Secteur.create([
    { code: 'RBT-CENTRE', nom: 'Rabat Centre & Agdal', actif: true, description: 'Zone centrale Rabat et Agdal' },
    { code: 'RBT-SUD', nom: 'Rabat Sud & Témara', actif: true, description: 'Zone Hay Riad, Souissi et Témara' },
    { code: 'OLD-ZONE', nom: 'Ancienne Zone Salé Ouest', actif: false, description: 'Secteur archivé' },
  ]);

  const [site1, site2, site3, site4, site5, site6] = await Site.create([
    {
      nom: 'Agence Agdal',
      adresse: '24 Avenue Fal Ould Oumeir, Agdal, Rabat',
      client: client1._id,
      secteur: secteurNord._id,
      location: { type: 'Point', coordinates: [-6.8475, 34.0085] },
    },
    {
      nom: 'Station Hay Riad',
      adresse: '12 Avenue Annakhil, Hay Riad, Rabat',
      client: client1._id,
      secteur: secteurSud._id,
      location: { type: 'Point', coordinates: [-6.866, 33.963] },
    },
    {
      nom: 'Dépôt Salé Tabriquet',
      adresse: '45 Avenue Mohammed V, Tabriquet, Salé',
      client: client1._id,
      secteur: secteurNord._id,
      location: { type: 'Point', coordinates: [-6.808, 34.045] },
    },
    {
      nom: 'Ancien Site Océan',
      adresse: '8 Rue de Tanger, Quartier Océan, Rabat',
      client: client1._id,
      secteur: secteurInactif._id,
      location: { type: 'Point', coordinates: [-6.849, 34.022] },
    },
    {
      nom: 'Plateforme Témara',
      adresse: '102 Boulevard Hassan II, Témara',
      client: client2._id,
      secteur: secteurSud._id,
      location: { type: 'Point', coordinates: [-6.912, 33.927] },
    },
    {
      nom: 'Hub Marrakech Guéliz',
      adresse: '80 Avenue Mohammed V, Guéliz, Marrakech',
      client: client2._id,
      secteur: secteurNord._id,
      location: { type: 'Point', coordinates: [-7.9811, 31.6295] },
    },
  ]);

  const interventions = await Intervention.create([
    {
      titre: 'Fuite vanne principale',
      description: 'Baisse de pression détectée sur le collecteur',
      site: site1._id,
      secteur: secteurNord._id,
      client: client1._id,
      location: site1.location,
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      historique: [{ statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client1._id, role: 'client', date: minutesAgo(120) }],
      createdAt: minutesAgo(120),
    },
    {
      titre: 'Alarme pompe de relevage',
      description: 'Déclenchement capteur niveau haut',
      site: site2._id,
      secteur: secteurSud._id,
      client: client1._id,
      location: site2.location,
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      historique: [{ statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client1._id, role: 'client', date: minutesAgo(110) }],
      createdAt: minutesAgo(110),
    },
    {
      titre: 'Panne tableau électrique',
      description: 'Disjonction intermittente du secteur B',
      site: site3._id,
      secteur: secteurNord._id,
      client: client1._id,
      location: site3.location,
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      historique: [{ statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client1._id, role: 'client', date: minutesAgo(100) }],
      createdAt: minutesAgo(100),
    },
    {
      titre: 'Sonde température HS',
      description: 'Absence de remontée télémétrie chambre froide',
      site: site5._id,
      secteur: secteurSud._id,
      client: client2._id,
      location: site5.location,
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      historique: [{ statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client2._id, role: 'client', date: minutesAgo(95) }],
      createdAt: minutesAgo(95),
    },
    {
      titre: 'Contrôle compresseur',
      description: 'Vibrations anormales signalées ce matin',
      site: site1._id,
      secteur: secteurNord._id,
      client: client1._id,
      location: site1.location,
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      historique: [{ statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client1._id, role: 'client', date: minutesAgo(80) }],
      createdAt: minutesAgo(80),
    },
    {
      titre: 'Intervention distante Marrakech',
      description: 'Défaut groupe électrogène site Marrakech',
      site: site6._id,
      secteur: secteurNord._id,
      client: client2._id,
      location: site6.location,
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      historique: [{ statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client2._id, role: 'client', date: minutesAgo(70) }],
      createdAt: minutesAgo(70),
    },
    {
      titre: 'Remplacement relais Témara',
      description: 'Relais contacteur défectueux pris en charge',
      site: site5._id,
      secteur: secteurSud._id,
      client: client2._id,
      technicien: tech2._id,
      location: site5.location,
      statut: STATUTS.AFFECTEE,
      affecteeLe: minutesAgo(20),
      historique: [
        { statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client2._id, role: 'client', date: minutesAgo(50) },
        { statut: STATUTS.AFFECTEE, acteur: tech2._id, role: 'technicien', date: minutesAgo(20) },
      ],
      createdAt: minutesAgo(50),
    },
    {
      titre: 'Réparation capteur Nord #1',
      description: 'Clôturée en 30 min',
      site: site1._id,
      secteur: secteurNord._id,
      client: client1._id,
      technicien: tech1._id,
      location: site1.location,
      statut: STATUTS.TERMINEE,
      affecteeLe: minutesAgo(25),
      demarreeLe: minutesAgo(20),
      clotureeLe: now,
      historique: [
        { statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client1._id, role: 'client', date: minutesAgo(30) },
        { statut: STATUTS.AFFECTEE, acteur: tech1._id, role: 'technicien', date: minutesAgo(25) },
        { statut: STATUTS.EN_COURS, acteur: tech1._id, role: 'technicien', date: minutesAgo(20) },
        { statut: STATUTS.TERMINEE, acteur: tech1._id, role: 'technicien', date: now },
      ],
      notes: [{ texte: 'Capteur remplacé et calibré.', auteur: tech1._id, role: 'technicien', date: minutesAgo(5) }],
      createdAt: minutesAgo(30),
    },
    {
      titre: 'Réparation armoire Nord #2',
      description: 'Clôturée en 90 min',
      site: site3._id,
      secteur: secteurNord._id,
      client: client1._id,
      technicien: tech1._id,
      location: site3.location,
      statut: STATUTS.TERMINEE,
      affecteeLe: minutesAgo(80),
      demarreeLe: minutesAgo(60),
      clotureeLe: now,
      historique: [
        { statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client1._id, role: 'client', date: minutesAgo(90) },
        { statut: STATUTS.AFFECTEE, acteur: tech1._id, role: 'technicien', date: minutesAgo(80) },
        { statut: STATUTS.EN_COURS, acteur: tech1._id, role: 'technicien', date: minutesAgo(60) },
        { statut: STATUTS.TERMINEE, acteur: tech1._id, role: 'technicien', date: now },
      ],
      createdAt: minutesAgo(90),
    },
    {
      titre: 'Maintenance archivée Océan',
      description: 'Intervention historique sur secteur désactivé depuis',
      site: site4._id,
      secteur: secteurInactif._id,
      client: client1._id,
      technicien: tech1._id,
      location: site4.location,
      statut: STATUTS.TERMINEE,
      affecteeLe: minutesAgo(40),
      demarreeLe: minutesAgo(30),
      clotureeLe: now,
      historique: [
        { statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client1._id, role: 'client', date: minutesAgo(45) },
        { statut: STATUTS.AFFECTEE, acteur: tech1._id, role: 'technicien', date: minutesAgo(40) },
        { statut: STATUTS.EN_COURS, acteur: tech1._id, role: 'technicien', date: minutesAgo(30) },
        { statut: STATUTS.TERMINEE, acteur: tech1._id, role: 'technicien', date: now },
      ],
      createdAt: minutesAgo(45),
    },
  ]);

  return {
    users: [client1, client2, tech1, tech2],
    secteurs: [secteurNord, secteurSud, secteurInactif],
    sites: [site1, site2, site3, site4, site5, site6],
    interventions,
  };
}

module.exports = { seedDatabase };
