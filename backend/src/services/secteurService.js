const { Secteur } = require('../models');

async function listSecteurs(filter = {}) {
  const query = {};
  if (typeof filter.actif === 'boolean') {
    query.actif = filter.actif;
  }
  return Secteur.find(query).sort({ nom: 1 });
}

module.exports = {
  listSecteurs,
};
