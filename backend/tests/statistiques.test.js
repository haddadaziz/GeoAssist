const mongoose = require('mongoose');
const { Intervention, STATUTS } = require('../src/models');
const statistiqueService = require('../src/services/statistiqueService');

describe('Client statistics aggregation service (GEOAS-31, GEOAS-23)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('builds pipeline matching client, optional period, grouping by sector, and including inactive sectors', () => {
    const clientId = new mongoose.Types.ObjectId().toString();
    const bounds = statistiqueService.parsePeriodBounds('2026-01-01', '2026-01-31');
    const pipeline = statistiqueService.buildClientStatsPipeline(clientId, bounds);

    expect(pipeline[0].$match.client).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(pipeline[0].$match.createdAt.$gte).toEqual(new Date('2026-01-01'));
    expect(pipeline[0].$match.createdAt.$lte).toEqual(new Date('2026-01-31T23:59:59.999Z'));

    expect(pipeline[1].$group._id).toBe('$secteur');
    expect(pipeline[1].$group.terminees.$sum.$cond[0].$eq[1]).toBe(STATUTS.TERMINEE);

    const lookupStage = pipeline.find((s) => s.$lookup);
    expect(lookupStage.$lookup.from).toBe('secteurs');
  });

  it('rejects reversed date ranges with 400', async () => {
    const clientId = new mongoose.Types.ObjectId().toString();
    await expect(
      statistiqueService.getClientStatsBySector(clientId, {
        dateDebut: '2026-02-10',
        dateFin: '2026-02-01',
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('delegates execution to Intervention.aggregate', async () => {
    const clientId = new mongoose.Types.ObjectId().toString();
    const mockResult = [
      { code: 'NORD', nom: 'Nord', actif: true, total: 3, terminees: 2, delaiMoyenMinutes: 60 },
    ];
    const spy = jest.spyOn(Intervention, 'aggregate').mockResolvedValue(mockResult);

    const res = await statistiqueService.getClientStatsBySector(clientId, {});
    expect(spy).toHaveBeenCalledTimes(1);
    expect(res).toEqual(mockResult);
  });
});
