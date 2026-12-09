const bcrypt = require('bcryptjs');
const { User, Secteur, Site, Intervention, STATUTS } = require('../models');

/**
 * Populate MongoDB with a deterministic demo & acceptance dataset:
 * 2 clients, 2 technicians, 3 sectors (1 inactive), 6 sites, 10 interventions.
 */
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
      position: { type: 'Point', coordinates: [2.3522, 48.8566] }, // Paris Châtelet
      positionMiseAJourLe: now,
    },
    {
      nom: 'Sonia Laurent (Technicien)',
      email: 'tech2@geoassist.fr',
      motDePasse: techHash,
      role: 'technicien',
      disponible: false,
      position: { type: 'Point', coordinates: [4.8357, 45.764] }, // Lyon
      positionMiseAJourLe: now,
    },
  ]);

  const [secteurNord, secteurSud, secteurInactif] = await Secteur.create([
    { code: 'IDF-NORD', nom: 'Île-de-France Nord', actif: true, description: 'Zone nord Paris' },
    { code: 'IDF-SUD', nom: 'Île-de-France Sud', actif: true, description: 'Zone sud Paris' },
    { code: 'OLD-ZONE', nom: 'Ancienne Zone Ouest', actif: false, description: 'Secteur archivé' },
  ]);

  const [site1, site2, site3, site4, site5, site6] = await Site.create([
    {
      nom: 'Entrepôt République',
      adresse: '15 Place de la République, Paris',
      client: client1._id,
      secteur: secteurNord._id,
      location: { type: 'Point', coordinates: [2.362, 48.865] }, // ~1.2 km
    },
    {
      nom: 'Station Tolbiac',
      adresse: '42 Rue de Tolbiac, Paris',
      client: client1._id,
      secteur: secteurSud._id,
      location: { type: 'Point', coordinates: [2.35, 48.828] }, // ~3.2 km
    },
    {
      nom: 'Dépôt Aubervilliers',
      adresse: '8 Avenue Victor Hugo, Aubervilliers',
      client: client1._id,
      secteur: secteurNord._id,
      location: { type: 'Point', coordinates: [2.44, 48.9] }, // ~8.0 km
    },
    {
      nom: 'Ancien Site Nanterre',
      adresse: '3 Rue des Terrasses, Nanterre',
      client: client1._id,
      secteur: secteurInactif._id,
      location: { type: 'Point', coordinates: [2.25, 48.89] }, // ~8.3 km
    },
    {
      nom: 'Plateforme Noisy',
      adresse: '20 Boulevard du Levant, Noisy-le-Grand',
      client: client2._id,
      secteur: secteurSud._id,
      location: { type: 'Point', coordinates: [2.55, 48.84] }, // ~14.6 km
    },
    {
      nom: 'Hub Lyon Part-Dieu',
      adresse: '120 Rue Garibaldi, Lyon',
      client: client2._id,
      secteur: secteurNord._id,
      location: { type: 'Point', coordinates: [4.8357, 45.764] }, // ~392 km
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
      titre: 'Intervention distante Lyon',
      description: 'Défaut groupe électrogène site Lyon',
      site: site6._id,
      secteur: secteurNord._id,
      client: client2._id,
      location: site6.location,
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      historique: [{ statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client2._id, role: 'client', date: minutesAgo(70) }],
      createdAt: minutesAgo(70),
    },
    {
      titre: 'Remplacement relais Noisy',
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
      titre: 'Maintenance archivée Nanterre',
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
