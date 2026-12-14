const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { Intervention, STATUTS } = require('../src/models');
const { seedDatabase } = require('../src/seed/seedData');

describe('Functional acceptance suite on real MongoDB & seed dataset (GEOAS-32, GEOAS-34)', () => {
  let mongoServer;
  let seeded;
  let client1Token;
  let client2Token;
  let tech1Token;
  let tech2Token;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Intervention.syncIndexes();
    seeded = await seedDatabase({ clearExisting: true });

    const login = async (email, motDePasse) => {
      const res = await request(app).post('/api/auth/login').send({ email, motDePasse });
      return res.body.token;
    };

    client1Token = await login('client1@geoassist.fr', 'Client123!');
    client2Token = await login('client2@geoassist.fr', 'Client123!');
    tech1Token = await login('tech1@geoassist.fr', 'Tech123!');
    tech2Token = await login('tech2@geoassist.fr', 'Tech123!');
  }, 60000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('seed creates exact counts: 2 clients, 2 techs, 3 secteurs (1 inactive), 6 sites, 10 interventions', () => {
    expect(seeded.users).toHaveLength(4);
    expect(seeded.secteurs).toHaveLength(3);
    expect(seeded.secteurs.filter((s) => !s.actif)).toHaveLength(1);
    expect(seeded.sites).toHaveLength(6);
    expect(seeded.interventions).toHaveLength(10);
  });

  it('enforces client isolation on GET /api/sites and GET /api/interventions/:id (403)', async () => {
    const sitesRes = await request(app)
      .get('/api/sites')
      .set('Authorization', `Bearer ${client1Token}`)
      .expect(200);
    expect(sitesRes.body.sites).toHaveLength(4);

    const client2Site = seeded.sites.find((s) => s.nom === 'Plateforme Témara');
    await request(app)
      .patch(`/api/sites/${client2Site._id}`)
      .set('Authorization', `Bearer ${client1Token}`)
      .send({ nom: 'Piratage' })
      .expect(403);
  });

  it('freezes site coordinates and sector after signalement while keeping nom editable', async () => {
    const site1 = seeded.sites.find((s) => s.nom === 'Agence Agdal');
    await request(app)
      .patch(`/api/sites/${site1._id}`)
      .set('Authorization', `Bearer ${client1Token}`)
      .send({ location: { type: 'Point', coordinates: [-6.84, 34.01] } })
      .expect(409);

    const okRes = await request(app)
      .patch(`/api/sites/${site1._id}`)
      .set('Authorization', `Bearer ${client1Token}`)
      .send({ nom: 'Agence Agdal Rénovée' })
      .expect(200);
    expect(okRes.body.site.nom).toBe('Agence Agdal Rénovée');
  });

  it('executes real $geoNear proximity search sorted ascending, capped at 5, excluding faraway and claimed', async () => {
    const r2 = await request(app)
      .get('/api/interventions/proches?rayonKm=2')
      .set('Authorization', `Bearer ${tech1Token}`)
      .expect(200);
    expect(r2.body.interventions).toHaveLength(2);
    expect(r2.body.interventions[0].distanceKm).toBeLessThan(2);

    const r50 = await request(app)
      .get('/api/interventions/proches?rayonKm=50')
      .set('Authorization', `Bearer ${tech1Token}`)
      .expect(200);
    expect(r50.body.interventions).toHaveLength(5);
    const distances = r50.body.interventions.map((i) => i.distanceKm);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(r50.body.interventions.some((i) => i.titre === 'Intervention distante Marrakech')).toBe(false);
  });

  it('computes real client sector statistics including inactive sectors and resolution delay average', async () => {
    const res = await request(app)
      .get('/api/statistiques/secteurs')
      .set('Authorization', `Bearer ${client1Token}`)
      .expect(200);

    const nord = res.body.statistiques.find((s) => s.code === 'RBT-CENTRE');
    expect(nord.total).toBe(5);
    expect(nord.terminees).toBe(2);
    expect(nord.delaiMoyenMinutes).toBeCloseTo(60, 0);

    const oldZone = res.body.statistiques.find((s) => s.code === 'OLD-ZONE');
    expect(oldZone).toBeDefined();
    expect(oldZone.actif).toBe(false);
    expect(oldZone.total).toBe(1);

    const sud = res.body.statistiques.find((s) => s.code === 'RBT-SUD');
    expect(sud.total).toBe(1);
    expect(sud.terminees).toBe(0);
    expect(sud.delaiMoyenMinutes).toBeNull();
  });

  it('prevents concurrent claim (200 + 409) and completes full mission lifecycle with notes', async () => {
    const openItem = seeded.interventions.find((i) => i.titre === 'Fuite vanne principale');

    await request(app)
      .patch(`/api/interventions/${openItem._id}/prise-en-charge`)
      .set('Authorization', `Bearer ${tech2Token}`)
      .send({ rayonKm: 50 })
      .expect(409);

    const [resA, resB] = await Promise.all([
      request(app)
        .patch(`/api/interventions/${openItem._id}/prise-en-charge`)
        .set('Authorization', `Bearer ${tech1Token}`)
        .send({ rayonKm: 50 }),
      request(app)
        .patch(`/api/interventions/${openItem._id}/prise-en-charge`)
        .set('Authorization', `Bearer ${tech1Token}`)
        .send({ rayonKm: 50 }),
    ]);
    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([200, 409]);

    await request(app)
      .patch(`/api/interventions/${openItem._id}/statut`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ statut: STATUTS.TERMINEE })
      .expect(409);

    await request(app)
      .patch(`/api/interventions/${openItem._id}/statut`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ statut: STATUTS.EN_COURS })
      .expect(200);

    await request(app)
      .post(`/api/interventions/${openItem._id}/notes`)
      .set('Authorization', `Bearer ${client1Token}`)
      .send({ texte: 'Accès portail code 1234' })
      .expect(201);

    const closed = await request(app)
      .patch(`/api/interventions/${openItem._id}/statut`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ statut: STATUTS.TERMINEE })
      .expect(200);

    expect(closed.body.intervention.statut).toBe(STATUTS.TERMINEE);
    expect(closed.body.intervention.historique).toHaveLength(4);

    await request(app)
      .post(`/api/interventions/${openItem._id}/notes`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ texte: 'Trop tard' })
      .expect(409);

    await request(app)
      .get(`/api/interventions/${openItem._id}`)
      .set('Authorization', `Bearer ${client2Token}`)
      .expect(403);
  });
});
