const asyncHandler = require('../utils/asyncHandler');
const technicienService = require('../services/technicienService');

const updatePosition = asyncHandler(async (req, res) => {
  const user = await technicienService.updatePosition(req.user._id, req.body.position);
  res.status(200).json({ user });
});

const updateDisponibilite = asyncHandler(async (req, res) => {
  const user = await technicienService.updateDisponibilite(
    req.user._id,
    req.body.disponible
  );
  res.status(200).json({ user });
});

module.exports = {
  updatePosition,
  updateDisponibilite,
};
