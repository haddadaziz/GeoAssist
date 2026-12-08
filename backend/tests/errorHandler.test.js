const { body } = require('express-validator');
const AppError = require('../src/utils/AppError');
const { errorHandler, notFound } = require('../src/middlewares/errorHandler');
const { validate } = require('../src/middlewares/validate');

function createMockRes() {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('Centralized error handling and validation', () => {
  it('supports AppError factories for 400, 401, 403, 404, 409', () => {
    expect(AppError.badRequest().statusCode).toBe(400);
    expect(AppError.unauthorized().statusCode).toBe(401);
    expect(AppError.forbidden().statusCode).toBe(403);
    expect(AppError.notFound().statusCode).toBe(404);
    expect(AppError.conflict().statusCode).toBe(409);
  });

  it('normalizes Mongoose CastError, ValidationError, duplicate key 11000, and JWT errors', () => {
    const resCast = createMockRes();
    errorHandler({ name: 'CastError', path: 'id' }, {}, resCast, () => {});
    expect(resCast.statusCode).toBe(400);

    const resDup = createMockRes();
    errorHandler({ code: 11000, keyPattern: { email: 1 } }, {}, resDup, () => {});
    expect(resDup.statusCode).toBe(409);

    const resJwt = createMockRes();
    errorHandler({ name: 'TokenExpiredError' }, {}, resJwt, () => {});
    expect(resJwt.statusCode).toBe(401);

    const resVal = createMockRes();
    errorHandler(
      { name: 'ValidationError', errors: { nom: { path: 'nom', message: 'Requis' } } },
      {},
      resVal,
      () => {}
    );
    expect(resVal.statusCode).toBe(400);
    expect(resVal.body.error.details).toEqual([{ field: 'nom', message: 'Requis' }]);
  });

  it('notFound forwards a 404 AppError', () => {
    const next = jest.fn();
    notFound({ originalUrl: '/api/unknown' }, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
  });

  it('validate middleware forwards 400 AppError on invalid payload', async () => {
    const middlewares = validate([body('email').isEmail().withMessage('Email invalide')]);
    const req = { body: { email: 'not-an-email' } };
    const next = jest.fn();

    for (const mw of middlewares) {
      await mw(req, {}, next);
    }

    const lastArg = next.mock.calls[next.mock.calls.length - 1][0];
    expect(lastArg).toBeInstanceOf(AppError);
    expect(lastArg.statusCode).toBe(400);
    expect(lastArg.details).toEqual([{ field: 'email', message: 'Email invalide' }]);
  });
});
