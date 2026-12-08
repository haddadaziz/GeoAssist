const { getHealth } = require('../src/controllers/healthController');

describe('healthController.getHealth', () => {
  it('returns status ok and service metadata', () => {
    const req = {};
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const res = { status };

    getHealth(req, res);

    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'ok',
        service: 'geoassist-api',
        timestamp: expect.any(String),
      })
    );
  });
});
