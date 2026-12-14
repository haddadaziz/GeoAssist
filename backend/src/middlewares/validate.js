const { validationResult, param, body } = require('express-validator');
const AppError = require('../utils/AppError');

function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const details = result.array({ onlyFirstError: true }).map((item) => ({
    field: item.path,
    message: item.msg,
  }));

  return next(AppError.badRequest('Données de requête invalides', details));
}

function validate(chains) {
  return [...chains, handleValidationErrors];
}


function validateObjectIdParam(paramName = 'id') {
  return param(paramName).isMongoId().withMessage(`Paramètre "${paramName}" invalide`);
}

function geoPointValidation(field = 'location') {
  return [
    body(field).isObject().withMessage(`"${field}" doit être un objet GeoJSON Point`),
    body(`${field}.type`)
      .equals('Point')
      .withMessage(`"${field}.type" doit valoir "Point"`),
    body(`${field}.coordinates`)
      .isArray({ min: 2, max: 2 })
      .withMessage(`"${field}.coordinates" doit contenir [longitude, latitude]`),
    body(`${field}.coordinates[0]`)
      .isFloat({ min: -180, max: 180 })
      .withMessage('La longitude doit être comprise entre -180 et 180'),
    body(`${field}.coordinates[1]`)
      .isFloat({ min: -90, max: 90 })
      .withMessage('La latitude doit être comprise entre -90 et 90'),
  ];
}

module.exports = {
  handleValidationErrors,
  validate,
  validateObjectIdParam,
  geoPointValidation,
};
