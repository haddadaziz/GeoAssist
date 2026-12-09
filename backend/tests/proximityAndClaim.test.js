const { Intervention, STATUTS } = require('../src/models');
const interventionService = require('../src/services/interventionService');

describe('Proximity search ($geoNear) and atomic claim (GEOAS-29, GEOAS-30, GEOAS-18, GEOAS-19)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('buildProximityPipeline starts with $geoNear, limits to 5, and projects required fields', () => {
    const pipeline = interventionService.buildProximityPipeline(
      { type: 'Point', coordinates: [2.3522, 48.8566] },
      12
    );

    expect(pipeline[0]).toEqual({
      $geoNear: {
        near: { type: 'Point', coordinates: [2.3522, 48.8566] },
        distanceField: 'distanceMetres',
        maxDistance: 12000,
        spherical: true,
        query: { statut: STATUTS.A_PRENDRE_EN_CHARGE },
      },
    });
    expect(pipeline[1]).toEqual({ $limit: 5 });
    const projectStage = pipeline.find((stage) => stage.$project);
    expect(projectStage.$project).toEqual(
      expect.objectContaining({
        id: '$_id',
        titre: 1,
        nomDuSite: '$siteDoc.nom',
        distanceKm: expect.any(Object),
      })
    );
  });

  it.each([
    ['unavailable technician', { _id: 't1', disponible: false, position: { type: 'Point', coordinates: [2.35, 48.85] } }, null, 409],
    ['missing position', { _id: 't1', disponible: true, position: null }, null, 400],
    ['busy technician with active mission', { _id: 't1', disponible: true, position: { type: 'Point', coordinates: [2.35, 48.85] } }, { _id: 'active-1' }, 409],
  ])('rejects ineligible technician (%s)', async (_label, tech, activeMission, expectedStatus) => {
    jest.spyOn(Intervention, 'exists').mockResolvedValue(activeMission);

    await expect(
      interventionService.findNearbyInterventions(tech, 10)
    ).rejects.toMatchObject({ statusCode: expectedStatus });
  });

  it('rejects out-of-bounds radius (< 0.1 or > 50 km) with 400', async () => {
    const tech = { _id: 't1', disponible: true, position: { type: 'Point', coordinates: [2.35, 48.85] } };
    await expect(interventionService.findNearbyInterventions(tech, 0.05)).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(interventionService.findNearbyInterventions(tech, 51)).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('claimIntervention atomically sets statut, technicien, and history in one update', async () => {
    const tech = {
      _id: 'tech-1',
      disponible: true,
      position: { type: 'Point', coordinates: [2.3522, 48.8566] },
    };

    jest.spyOn(Intervention, 'exists').mockResolvedValue(null);
    jest.spyOn(Intervention, 'findById').mockResolvedValueOnce({
      _id: 'int-1',
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      technicien: null,
      location: { type: 'Point', coordinates: [2.36, 48.86] },
    });

    const updateSpy = jest.spyOn(Intervention, 'findOneAndUpdate').mockResolvedValue({
      _id: 'int-1',
      statut: STATUTS.AFFECTEE,
      technicien: 'tech-1',
    });

    const chain = { populate: jest.fn() };
    chain.populate.mockImplementation((field) => {
      if (field === 'notes.auteur') {
        return Promise.resolve({
          _id: 'int-1',
          statut: STATUTS.AFFECTEE,
          technicien: { _id: 'tech-1' },
        });
      }
      return chain;
    });
    jest.spyOn(Intervention, 'findById').mockReturnValueOnce(chain);

    const claimed = await interventionService.claimIntervention('int-1', tech, 10);

    expect(updateSpy).toHaveBeenCalledWith(
      {
        _id: 'int-1',
        statut: STATUTS.A_PRENDRE_EN_CHARGE,
        technicien: null,
      },
      {
        $set: {
          statut: STATUTS.AFFECTEE,
          technicien: 'tech-1',
          affecteeLe: expect.any(Date),
        },
        $push: {
          historique: {
            statut: STATUTS.AFFECTEE,
            acteur: 'tech-1',
            role: 'technicien',
            date: expect.any(Date),
            commentaire: 'Prise en charge par le technicien',
          },
        },
      },
      { new: true }
    );
    expect(claimed.statut).toBe(STATUTS.AFFECTEE);
  });

  it('claimIntervention rejects concurrent claim with 409', async () => {
    const tech = {
      _id: 'tech-2',
      disponible: true,
      position: { type: 'Point', coordinates: [2.3522, 48.8566] },
    };

    jest.spyOn(Intervention, 'exists').mockResolvedValue(null);
    jest.spyOn(Intervention, 'findById').mockResolvedValue({
      _id: 'int-1',
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      technicien: null,
      location: { type: 'Point', coordinates: [2.36, 48.86] },
    });
    jest.spyOn(Intervention, 'findOneAndUpdate').mockResolvedValue(null);

    await expect(interventionService.claimIntervention('int-1', tech, 10)).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it('claimIntervention rejects out-of-radius intervention with 409', async () => {
    const tech = {
      _id: 'tech-1',
      disponible: true,
      position: { type: 'Point', coordinates: [2.3522, 48.8566] }, // Paris
    };

    jest.spyOn(Intervention, 'exists').mockResolvedValue(null);
    jest.spyOn(Intervention, 'findById').mockResolvedValue({
      _id: 'int-far',
      statut: STATUTS.A_PRENDRE_EN_CHARGE,
      technicien: null,
      location: { type: 'Point', coordinates: [4.8357, 45.764] }, // Lyon (~392 km)
    });

    await expect(interventionService.claimIntervention('int-far', tech, 20)).rejects.toMatchObject({
      statusCode: 409,
    });
  });
});
