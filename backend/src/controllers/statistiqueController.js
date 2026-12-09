const asyncHandler = require('../utils/asyncHandler');
const statistiqueService = require('../services/statistiqueService');

const getStatsBySector = asyncHandler(async (req, res) => {
  const statistiques = await statistiqueService.getClientStatsBySector(req.user._id, {
    dateDebut: req.query.dateDebut,
    dateFin: req.query.dateFin,
  });
  res.status(200).json({ statistiques });
});

module.exports = {
  getStatsBySector,
};
