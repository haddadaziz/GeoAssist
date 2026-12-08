const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');

const login = asyncHandler(async (req, res) => {
  const result = await authService.login({
    email: req.body.email,
    motDePasse: req.body.motDePasse,
  });
  res.status(200).json(result);
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    user: authService.sanitizeUser(req.user),
  });
});

module.exports = {
  login,
  getMe,
};
