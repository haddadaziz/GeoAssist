const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../src/config/env');
const { User } = require('../src/models');
const authService = require('../src/services/authService');
const authController = require('../src/controllers/authController');

describe('Auth service and controller (GEOAS-40)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('logs in valid user, returns JWT and sanitized user without password', async () => {
    const hash = await bcrypt.hash('Secret123!', 10);
    const fakeUser = {
      _id: '507f1f77bcf86cd799439011',
      nom: 'Client Test',
      email: 'client@geoassist.fr',
      motDePasse: hash,
      role: 'client',
      disponible: false,
    };

    jest.spyOn(User, 'findOne').mockReturnValue({
      select: jest.fn().mockResolvedValue(fakeUser),
    });

    const result = await authService.login({
      email: 'Client@GeoAssist.fr',
      motDePasse: 'Secret123!',
    });

    expect(result.token).toEqual(expect.any(String));
    const decoded = jwt.verify(result.token, env.jwtSecret);
    expect(decoded.sub).toBe(fakeUser._id);
    expect(decoded.role).toBe('client');
    expect(result.user).toEqual({
      id: fakeUser._id,
      nom: 'Client Test',
      email: 'client@geoassist.fr',
      role: 'client',
      disponible: false,
      position: null,
      positionMiseAJourLe: null,
    });
    expect(result.user.motDePasse).toBeUndefined();
  });

  it('rejects unknown email or wrong password with 401', async () => {
    jest.spyOn(User, 'findOne').mockReturnValue({
      select: jest.fn().mockResolvedValue(null),
    });

    await expect(
      authService.login({ email: 'nobody@geoassist.fr', motDePasse: 'Secret123!' })
    ).rejects.toMatchObject({ statusCode: 401 });

    const hash = await bcrypt.hash('CorrectPass', 10);
    jest.spyOn(User, 'findOne').mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        email: 'c@geoassist.fr',
        motDePasse: hash,
        role: 'client',
      }),
    });

    await expect(
      authService.login({ email: 'c@geoassist.fr', motDePasse: 'WrongPass' })
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it('getMe returns sanitized req.user', async () => {
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    await authController.getMe(
      {
        user: {
          _id: 'u1',
          nom: 'Tech',
          email: 'tech@geoassist.fr',
          role: 'technicien',
          disponible: true,
        },
      },
      { status },
      jest.fn()
    );

    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      user: expect.objectContaining({ id: 'u1', role: 'technicien', disponible: true }),
    });
  });
});
