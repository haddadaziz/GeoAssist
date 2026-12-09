const mongoose = require('mongoose');
const { Intervention, STATUTS } = require('../models');
const AppError = require('../utils/AppError');

/**
 * Parse optional date boundaries for statistics filtering.
 */
function parsePeriodBounds(dateDebut, dateFin) {
  let start = null;
  let end = null;

  if (dateDebut) {
    start = new Date(dateDebut);
    if (Number.isNaN(start.getTime())) {
      throw AppError.badRequest('Date de début invalide');
    }
  }

  if (dateFin) {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateFin)
      ? `${dateFin}T23:59:59.999Z`
      : dateFin;
    end = new Date(normalized);
    if (Number.isNaN(end.getTime())) {
      throw AppError.badRequest('Date de fin invalide');
    }
  }

  if (start && end && start > end) {
    throw AppError.badRequest('La date de début doit précéder la date de fin');
  }

  return { start, end };
}

/**
 * Build the MongoDB aggregation pipeline for client sector statistics.
 */
function buildClientStatsPipeline(clientId, { start, end } = {}) {
  const matchStage = {
    client: new mongoose.Types.ObjectId(clientId),
  };

  if (start || end) {
    matchStage.createdAt = {};
    if (start) matchStage.createdAt.$gte = start;
    if (end) matchStage.createdAt.$lte = end;
  }

  return [
    { $match: matchStage },
    {
      $group: {
        _id: '$secteur',
        total: { $sum: 1 },
        terminees: {
          $sum: {
            $cond: [{ $eq: ['$statut', STATUTS.TERMINEE] }, 1, 0],
          },
        },
        delaiMoyenMinutes: {
          $avg: {
            $cond: [
              {
                $and: [
                  { $eq: ['$statut', STATUTS.TERMINEE] },
                  { $ne: ['$clotureeLe', null] },
                ],
              },
              {
                $divide: [{ $subtract: ['$clotureeLe', '$createdAt'] }, 60000],
              },
              null,
            ],
          },
        },
      },
    },
    {
      $lookup: {
        from: 'secteurs',
        localField: '_id',
        foreignField: '_id',
        as: 'secteurDoc',
      },
    },
    { $unwind: '$secteurDoc' },
    {
      $project: {
        _id: 0,
        secteurId: '$_id',
        code: '$secteurDoc.code',
        nom: '$secteurDoc.nom',
        actif: '$secteurDoc.actif',
        total: 1,
        terminees: 1,
        delaiMoyenMinutes: {
          $cond: [
            { $ne: ['$delaiMoyenMinutes', null] },
            { $round: ['$delaiMoyenMinutes', 1] },
            null,
          ],
        },
      },
    },
    { $sort: { total: -1, nom: 1 } },
  ];
}

/**
 * Aggregate intervention statistics per sector for a client over an optional period.
 */
async function getClientStatsBySector(clientId, { dateDebut, dateFin } = {}) {
  const bounds = parsePeriodBounds(dateDebut, dateFin);
  const pipeline = buildClientStatsPipeline(clientId, bounds);
  return Intervention.aggregate(pipeline);
}

module.exports = {
  parsePeriodBounds,
  buildClientStatsPipeline,
  getClientStatsBySector,
};
