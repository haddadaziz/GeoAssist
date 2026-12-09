const { Site, Intervention, STATUTS } = require('../src/models');
const interventionService = require('../src/services/interventionService');

describe('Intervention reporting and listing (GEOAS-45, GEOAS-15, GEOAS-16)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rejects reporting on a site owned by another client with 403', async () => {
    jest.spyOn(Site, 'findById').mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        _id: 'site-1',
        client: 'other-client',
        secteur: { _id: 'sec-1', actif: true },
        location: { type: 'Point', coordinates: [2.35, 48.85] },
      }),
    });

    await expect(
      interventionService.createIntervention('client-1', {
        siteId: 'site-1',
        titre: 'Panne réseau',
        description: 'Perte de connexion totale',
      })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rejects reporting on a site in an inactive sector with 400', async () => {
    jest.spyOn(Site, 'findById').mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        _id: 'site-1',
        client: 'client-1',
        secteur: { _id: 'sec-1', actif: false },
        location: { type: 'Point', coordinates: [2.35, 48.85] },
      }),
    });

    await expect(
      interventionService.createIntervention('client-1', {
        siteId: 'site-1',
        titre: 'Panne réseau',
        description: 'Perte de connexion totale',
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('creates intervention copying site location, initial status, and history', async () => {
    jest.spyOn(Site, 'findById').mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        _id: 'site-1',
        client: 'client-1',
        secteur: { _id: 'sec-1', actif: true },
        location: { type: 'Point', coordinates: [2.3522, 48.8566] },
      }),
    });

    const createSpy = jest.spyOn(Intervention, 'create').mockResolvedValue({ _id: 'int-1' });
    const populateSec = jest.fn().mockResolvedValue({ _id: 'int-1', statut: STATUTS.A_PRENDRE_EN_CHARGE });
    const populateSite = jest.fn(() => ({ populate: populateSec }));
    jest.spyOn(Intervention, 'findById').mockReturnValue({ populate: populateSite });

    const created = await interventionService.createIntervention('client-1', {
      siteId: 'site-1',
      titre: 'Fuite vanne principale',
      description: 'Pression basse sur le circuit nord',
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        client: 'client-1',
        site: 'site-1',
        secteur: 'sec-1',
        statut: STATUTS.A_PRENDRE_EN_CHARGE,
        location: { type: 'Point', coordinates: [2.3522, 48.8566] },
        historique: [
          expect.objectContaining({
            statut: STATUTS.A_PRENDRE_EN_CHARGE,
            acteur: 'client-1',
            role: 'client',
          }),
        ],
      })
    );
    expect(created.statut).toBe(STATUTS.A_PRENDRE_EN_CHARGE);
  });

  it('listUserInterventions combines role scope with statut and secteur filters', async () => {
    const sort = jest.fn().mockResolvedValue([]);
    const chain = { populate: jest.fn(), sort };
    chain.populate.mockReturnValue(chain);
    const findSpy = jest.spyOn(Intervention, 'find').mockReturnValue(chain);

    await interventionService.listUserInterventions(
      { _id: 'client-1', role: 'client' },
      { statut: STATUTS.EN_COURS, secteur: 'sec-1' }
    );

    expect(findSpy).toHaveBeenCalledWith({
      client: 'client-1',
      statut: STATUTS.EN_COURS,
      secteur: 'sec-1',
    });
  });
});
