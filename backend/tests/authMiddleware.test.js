const jwt = require('jsonwebtoken');
const env = require('../src/config/env');
const { User, Site, Intervention } = require('../src/models');
const { authenticate, authorize } = require('../src/middlewares/auth');
const { loadOwnedSite, loadParticipantIntervention } = require('../src/middlewares/ownership');
const AppError = require('../src/utils/AppError');

function flushAsync() {
  return new Promise((resolve) => setImmediate(resolve));
}

describe('JWT authentication, role authorization, and resource ownership', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('authenticate rejects missing or invalid Bearer tokens with 401', async () => {
    const nextMissing = jest.fn();
    authenticate({ headers: {} }, {}, nextMissing);
    await flushAsync();
    expect(nextMissing).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));

    const nextBad = jest.fn();
    authenticate({ headers: { authorization: 'Bearer invalid.jwt.token' } }, {}, nextBad);
    await flushAsync();
    expect(nextBad).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('authenticate loads user from valid JWT and attaches req.user', async () => {
    const fakeUser = { _id: 'user-1', role: 'client', email: 'c@test.fr' };
    jest.spyOn(User, 'findById').mockResolvedValue(fakeUser);
    const token = jwt.sign({ sub: 'user-1', role: 'client' }, env.jwtSecret, { expiresIn: '1h' });

    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();
    authenticate(req, {}, next);
    await flushAsync();

    expect(User.findById).toHaveBeenCalledWith('user-1');
    expect(req.user).toEqual(fakeUser);
    expect(next).toHaveBeenCalledWith();
  });

  it('authorize enforces allowed roles with 403 on mismatch', () => {
    const mw = authorize('technicien');
    const nextForbidden = jest.fn();
    mw({ user: { _id: 'u1', role: 'client' } }, {}, nextForbidden);
    expect(nextForbidden).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));

    const nextOk = jest.fn();
    mw({ user: { _id: 'u2', role: 'technicien' } }, {}, nextOk);
    expect(nextOk).toHaveBeenCalledWith();
  });

  it('loadOwnedSite enforces 404 if missing and 403 if owned by another client', async () => {
    jest.spyOn(Site, 'findById').mockResolvedValueOnce(null);
    const next404 = jest.fn();
    loadOwnedSite('id')({ params: { id: 's1' }, user: { _id: 'c1' } }, {}, next404);
    await flushAsync();
    expect(next404).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));

    jest.spyOn(Site, 'findById').mockResolvedValueOnce({ _id: 's1', client: 'other-client' });
    const next403 = jest.fn();
    loadOwnedSite('id')({ params: { id: 's1' }, user: { _id: 'c1' } }, {}, next403);
    await flushAsync();
    expect(next403).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));

    const ownedSite = { _id: 's1', client: 'c1' };
    jest.spyOn(Site, 'findById').mockResolvedValueOnce(ownedSite);
    const req = { params: { id: 's1' }, user: { _id: 'c1' } };
    const nextOk = jest.fn();
    loadOwnedSite('id')(req, {}, nextOk);
    await flushAsync();
    expect(req.site).toEqual(ownedSite);
    expect(nextOk).toHaveBeenCalledWith();
  });

  it('loadParticipantIntervention allows only owning client or assigned technician', async () => {
    const intervention = { _id: 'i1', client: 'c1', technicien: 't1' };
    jest.spyOn(Intervention, 'findById').mockResolvedValue(intervention);

    const nextOtherTech = jest.fn();
    loadParticipantIntervention('id')(
      { params: { id: 'i1' }, user: { _id: 't2', role: 'technicien' } },
      {},
      nextOtherTech
    );
    await flushAsync();
    expect(nextOtherTech).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));

    const nextAssignedTech = jest.fn();
    loadParticipantIntervention('id')(
      { params: { id: 'i1' }, user: { _id: 't1', role: 'technicien' } },
      {},
      nextAssignedTech
    );
    await flushAsync();
    expect(nextAssignedTech).toHaveBeenCalledWith();
  });
});
