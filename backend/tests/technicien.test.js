const { User } = require('../src/models');
const technicienService = require('../src/services/technicienService');

describe('Technician position and availability service (GEOAS-49, GEOAS-17)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('saves GeoJSON position and timestamp together', async () => {
    const position = { type: 'Point', coordinates: [2.3522, 48.8566] };
    const spy = jest.spyOn(User, 'findByIdAndUpdate').mockResolvedValue({
      _id: 't1',
      nom: 'Tech',
      email: 'tech@geoassist.fr',
      role: 'technicien',
      disponible: false,
      position,
      positionMiseAJourLe: new Date(),
    });

    const user = await technicienService.updatePosition('t1', position);

    expect(spy).toHaveBeenCalledWith(
      't1',
      {
        $set: {
          position,
          positionMiseAJourLe: expect.any(Date),
        },
      },
      { new: true, runValidators: true }
    );
    expect(user.position).toEqual(position);
    expect(user.positionMiseAJourLe).toBeInstanceOf(Date);
  });

  it('updates technician availability flag', async () => {
    jest.spyOn(User, 'findByIdAndUpdate').mockResolvedValue({
      _id: 't1',
      nom: 'Tech',
      email: 'tech@geoassist.fr',
      role: 'technicien',
      disponible: true,
    });

    const user = await technicienService.updateDisponibilite('t1', true);
    expect(user.disponible).toBe(true);
  });
});
