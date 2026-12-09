const { Intervention, STATUTS } = require('../src/models');
const interventionService = require('../src/services/interventionService');

describe('Mission lifecycle transitions and journal notes (GEOAS-20, GEOAS-21, GEOAS-22, GEOAS-33)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rejects closing an intervention still in Affectée status with 409', async () => {
    await expect(
      interventionService.updateInterventionStatus(
        { _id: 'int-1', statut: STATUTS.AFFECTEE },
        STATUTS.TERMINEE,
        { _id: 'tech-1', role: 'technicien' }
      )
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('allows Affectée -> En cours and En cours -> Terminée recording timestamp and history', async () => {
    const updateSpy = jest.spyOn(Intervention, 'findOneAndUpdate').mockResolvedValue({
      _id: 'int-1',
    });
    const chain = { populate: jest.fn() };
    chain.populate.mockImplementation((field) => {
      if (field === 'notes.auteur') {
        return Promise.resolve({ _id: 'int-1', statut: STATUTS.TERMINEE });
      }
      return chain;
    });
    jest.spyOn(Intervention, 'findById').mockReturnValue(chain);

    await interventionService.updateInterventionStatus(
      { _id: 'int-1', statut: STATUTS.AFFECTEE },
      STATUTS.EN_COURS,
      { _id: 'tech-1', role: 'technicien' }
    );

    expect(updateSpy).toHaveBeenCalledWith(
      { _id: 'int-1', technicien: 'tech-1', statut: STATUTS.AFFECTEE },
      expect.objectContaining({
        $set: expect.objectContaining({
          statut: STATUTS.EN_COURS,
          demarreeLe: expect.any(Date),
        }),
      }),
      { new: true }
    );

    const closed = await interventionService.updateInterventionStatus(
      { _id: 'int-1', statut: STATUTS.EN_COURS },
      STATUTS.TERMINEE,
      { _id: 'tech-1', role: 'technicien' }
    );

    expect(updateSpy).toHaveBeenLastCalledWith(
      { _id: 'int-1', technicien: 'tech-1', statut: STATUTS.EN_COURS },
      expect.objectContaining({
        $set: expect.objectContaining({
          statut: STATUTS.TERMINEE,
          clotureeLe: expect.any(Date),
        }),
      }),
      { new: true }
    );
    expect(closed.statut).toBe(STATUTS.TERMINEE);
  });

  it('rejects adding a note on a closed (Terminée) intervention with 409', async () => {
    await expect(
      interventionService.addInterventionNote(
        { _id: 'int-1', statut: STATUTS.TERMINEE },
        { _id: 'client-1', role: 'client' },
        'Note tardive'
      )
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('adds a note with server-assigned author, role, and date when not closed', async () => {
    const updateSpy = jest.spyOn(Intervention, 'findOneAndUpdate').mockResolvedValue({
      _id: 'int-1',
    });
    const chain = { populate: jest.fn() };
    chain.populate.mockImplementation((field) => {
      if (field === 'notes.auteur') {
        return Promise.resolve({
          _id: 'int-1',
          notes: [{ texte: 'Vanne remplacée', role: 'technicien' }],
        });
      }
      return chain;
    });
    jest.spyOn(Intervention, 'findById').mockReturnValue(chain);

    const updated = await interventionService.addInterventionNote(
      { _id: 'int-1', statut: STATUTS.EN_COURS },
      { _id: 'tech-1', role: 'technicien' },
      'Vanne remplacée'
    );

    expect(updateSpy).toHaveBeenCalledWith(
      { _id: 'int-1', statut: { $ne: STATUTS.TERMINEE } },
      {
        $push: {
          notes: {
            texte: 'Vanne remplacée',
            auteur: 'tech-1',
            role: 'technicien',
            date: expect.any(Date),
          },
        },
      },
      { new: true, runValidators: true }
    );
    expect(updated.notes).toHaveLength(1);
  });
});
