const { Secteur, Site, Intervention } = require('../src/models');
const siteService = require('../src/services/siteService');
const secteurService = require('../src/services/secteurService');

describe('Secteurs and Sites services (GEOAS-12, GEOAS-13, GEOAS-14)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('listSecteurs passes actif filter when specified', async () => {
    const sort = jest.fn().mockResolvedValue([{ code: 'NORD', actif: true }]);
    const findSpy = jest.spyOn(Secteur, 'find').mockReturnValue({ sort });

    const result = await secteurService.listSecteurs({ actif: true });
    expect(findSpy).toHaveBeenCalledWith({ actif: true });
    expect(result).toHaveLength(1);
  });

  it('createSite rejects inactive or missing sector with 400', async () => {
    jest.spyOn(Secteur, 'findById').mockResolvedValue({ _id: 'sec1', actif: false });

    await expect(
      siteService.createSite('client-1', {
        nom: 'Entrepôt Nord',
        adresse: '1 rue A',
        secteur: 'sec1',
        location: { type: 'Point', coordinates: [2.35, 48.85] },
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('createSite assigns owner from clientId and populates sector', async () => {
    jest.spyOn(Secteur, 'findById').mockResolvedValue({ _id: 'sec1', actif: true });
    const createSpy = jest.spyOn(Site, 'create').mockResolvedValue({ _id: 'site-1' });
    const populate = jest.fn().mockResolvedValue({ _id: 'site-1', nom: 'Site A' });
    jest.spyOn(Site, 'findById').mockReturnValue({ populate });

    const created = await siteService.createSite('client-jwt-id', {
      nom: 'Site A',
      adresse: '10 avenue Victor Hugo',
      secteur: 'sec1',
      location: { type: 'Point', coordinates: [2.35, 48.85] },
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({ client: 'client-jwt-id', secteur: 'sec1' })
    );
    expect(created).toEqual({ _id: 'site-1', nom: 'Site A' });
  });

  it('updateSite allows nom/adresse change even after signalement, but rejects location/secteur change with 409', async () => {
    const save = jest.fn().mockResolvedValue(true);
    const siteDoc = {
      _id: 'site-1',
      nom: 'Ancien nom',
      adresse: 'Ancienne adresse',
      secteur: 'sec1',
      location: { type: 'Point', coordinates: [2.35, 48.85] },
      save,
    };

    jest.spyOn(Intervention, 'exists').mockResolvedValue({ _id: 'int-1' });
    jest.spyOn(Site, 'findById').mockReturnValue({
      populate: jest.fn().mockResolvedValue({ ...siteDoc, nom: 'Nouveau nom' }),
    });

    const updated = await siteService.updateSite(siteDoc, { nom: 'Nouveau nom' });
    expect(save).toHaveBeenCalled();
    expect(updated.nom).toBe('Nouveau nom');

    await expect(
      siteService.updateSite(siteDoc, { location: { type: 'Point', coordinates: [2.4, 48.9] } })
    ).rejects.toMatchObject({ statusCode: 409 });

    await expect(siteService.updateSite(siteDoc, { secteur: 'sec2' })).rejects.toMatchObject({
      statusCode: 409,
    });
  });
});
