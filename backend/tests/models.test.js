const mongoose = require('mongoose');
const { User, Secteur, Site, Intervention, STATUTS } = require('../src/models');

describe('Mongoose models validations and indexes', () => {
  it('validates GeoJSON Point coordinates bounds on Site', () => {
    const base = {
      nom: 'Site Test',
      adresse: '10 rue de la Paix, Paris',
      client: new mongoose.Types.ObjectId(),
      secteur: new mongoose.Types.ObjectId(),
    };

    const validSite = new Site({
      ...base,
      location: { type: 'Point', coordinates: [2.3522, 48.8566] },
    });
    expect(validSite.validateSync()).toBeUndefined();

    const outOfRangeLon = new Site({
      ...base,
      location: { type: 'Point', coordinates: [181, 48.8566] },
    });
    expect(outOfRangeLon.validateSync().errors['location.coordinates']).toBeDefined();

    const outOfRangeLat = new Site({
      ...base,
      location: { type: 'Point', coordinates: [2.3522, -91] },
    });
    expect(outOfRangeLat.validateSync().errors['location.coordinates']).toBeDefined();

    const wrongType = new Site({
      ...base,
      location: { type: 'Polygon', coordinates: [2.3522, 48.8566] },
    });
    expect(wrongType.validateSync().errors['location.type']).toBeDefined();
  });

  it('defines unique indexes on User.email and Secteur.code and 2dsphere on Intervention.location', () => {
    const userIndexes = User.schema.indexes();
    expect(userIndexes).toEqual(
      expect.arrayContaining([expect.arrayContaining([{ email: 1 }, expect.objectContaining({ unique: true })])])
    );

    const secteurIndexes = Secteur.schema.indexes();
    expect(secteurIndexes).toEqual(
      expect.arrayContaining([expect.arrayContaining([{ code: 1 }, expect.objectContaining({ unique: true })])])
    );

    const interventionIndexes = Intervention.schema.indexes();
    expect(interventionIndexes).toEqual(
      expect.arrayContaining([expect.arrayContaining([{ location: '2dsphere' }, expect.any(Object)])])
    );
    expect(interventionIndexes).toEqual(
      expect.arrayContaining([
        expect.arrayContaining([
          { technicien: 1 },
          expect.objectContaining({ unique: true, name: 'uniq_active_mission_per_technicien' }),
        ]),
      ])
    );
  });

  it('defaults technician disponible to false and intervention statut to À prendre en charge', () => {
    const tech = new User({
      nom: 'Tech One',
      email: 'tech1@geoassist.fr',
      motDePasse: 'hashed',
      role: 'technicien',
    });
    expect(tech.validateSync()).toBeUndefined();
    expect(tech.disponible).toBe(false);

    const intervention = new Intervention({
      titre: 'Fuite réseau',
      description: 'Perte de pression détectée',
      site: new mongoose.Types.ObjectId(),
      secteur: new mongoose.Types.ObjectId(),
      client: new mongoose.Types.ObjectId(),
      location: { type: 'Point', coordinates: [2.35, 48.85] },
    });
    expect(intervention.validateSync()).toBeUndefined();
    expect(intervention.statut).toBe(STATUTS.A_PRENDRE_EN_CHARGE);
  });

  it('rejects empty or >1000 char embedded notes on Intervention', () => {
    const intervention = new Intervention({
      titre: 'Panne électrique',
      description: 'Coupure générale sur tableau',
      site: new mongoose.Types.ObjectId(),
      secteur: new mongoose.Types.ObjectId(),
      client: new mongoose.Types.ObjectId(),
      location: { type: 'Point', coordinates: [2.35, 48.85] },
      notes: [
        {
          texte: 'a'.repeat(1001),
          auteur: new mongoose.Types.ObjectId(),
          role: 'client',
        },
      ],
    });
    const err = intervention.validateSync();
    expect(err.errors['notes.0.texte']).toBeDefined();
  });
});
