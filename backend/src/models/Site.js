const mongoose = require('mongoose');
const geoPointSchema = require('./geoPointSchema');

const siteSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: [true, 'Le nom du site est requis.'],
      trim: true,
      minlength: [2, 'Le nom du site doit contenir au moins 2 caractères.'],
      maxlength: [120, 'Le nom du site ne peut pas dépasser 120 caractères.'],
    },
    adresse: {
      type: String,
      required: [true, "L'adresse du site est requise."],
      trim: true,
      minlength: [3, "L'adresse doit contenir au moins 3 caractères."],
      maxlength: [250, "L'adresse ne peut pas dépasser 250 caractères."],
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Le client propriétaire est requis.'],
    },
    secteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Secteur',
      required: [true, 'Le secteur est requis.'],
    },
    location: {
      type: geoPointSchema,
      required: [true, 'La localisation GeoJSON du site est requise.'],
    },
  },
  {
    timestamps: true,
  }
);

siteSchema.index({ client: 1, secteur: 1 });
siteSchema.index({ location: '2dsphere' });

const Site = mongoose.model('Site', siteSchema);

module.exports = { Site };
