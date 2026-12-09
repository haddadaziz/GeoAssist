const asyncHandler = require('../utils/asyncHandler');
const secteurService = require('../services/secteurService');

const listSecteurs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.actif === 'true') {
    filter.actif = true;
  } else if (req.query.actif === 'false') {
    filter.actif = false;
  }

  const secteurs = await secteurService.listSecteurs(filter);
  res.status(200).json({ secteurs });
});

module.exports = {
  listSecteurs,
};
