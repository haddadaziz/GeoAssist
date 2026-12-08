const mongoose = require('mongoose');
const geoPointSchema = require('./geoPointSchema');

const STATUTS = {
  A_PRENDRE_EN_CHARGE: 'À prendre en charge',
  AFFECTEE: 'Affectée',
  EN_COURS: 'En cours',
  TERMINEE: 'Terminée',
};

const STATUT_VALUES = Object.values(STATUTS);

const historiqueEntrySchema = new mongoose.Schema(
  {
    statut: {
      type: String,
      enum: STATUT_VALUES,
      required: [true, "Le statut d'historique est requis."],
    },
    acteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, "L'acteur est requis."],
    },
    role: {
      type: String,
      enum: ['client', 'technicien'],
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
      required: true,
    },
    commentaire: {
      type: String,
      trim: true,
      maxlength: [300, 'Le commentaire ne peut pas dépasser 300 caractères.'],
    },
  },
  { _id: true }
);

const noteSchema = new mongoose.Schema(
  {
    texte: {
      type: String,
      required: [true, 'Le texte de la note est requis.'],
      trim: true,
      minlength: [1, 'La note doit contenir au moins 1 caractère.'],
      maxlength: [1000, 'La note ne peut pas dépasser 1000 caractères.'],
    },
    auteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, "L'auteur de la note est requis."],
    },
    role: {
      type: String,
      enum: ['client', 'technicien'],
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { _id: true }
);

const interventionSchema = new mongoose.Schema(
  {
    titre: {
      type: String,
      required: [true, 'Le titre est requis.'],
      trim: true,
      minlength: [3, 'Le titre doit contenir au moins 3 caractères.'],
      maxlength: [150, 'Le titre ne peut pas dépasser 150 caractères.'],
    },
    description: {
      type: String,
      required: [true, 'La description est requise.'],
      trim: true,
      minlength: [5, 'La description doit contenir au moins 5 caractères.'],
      maxlength: [2000, 'La description ne peut pas dépasser 2000 caractères.'],
    },
    site: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Site',
      required: [true, 'Le site est requis.'],
    },
    secteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Secteur',
      required: [true, 'Le secteur est requis.'],
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Le client est requis.'],
    },
    technicien: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    location: {
      type: geoPointSchema,
      required: [true, "La localisation GeoJSON de l'intervention est requise."],
    },
    statut: {
      type: String,
      enum: {
        values: STATUT_VALUES,
        message: 'Statut intervention invalide.',
      },
      default: STATUTS.A_PRENDRE_EN_CHARGE,
    },
    affecteeLe: {
      type: Date,
      default: null,
    },
    demarreeLe: {
      type: Date,
      default: null,
    },
    clotureeLe: {
      type: Date,
      default: null,
    },
    historique: {
      type: [historiqueEntrySchema],
      default: [],
    },
    notes: {
      type: [noteSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Mandatory 2dsphere index for $geoNear proximity queries
interventionSchema.index({ location: '2dsphere' });
interventionSchema.index({ client: 1, statut: 1, secteur: 1 });
interventionSchema.index({ client: 1, createdAt: 1 });
interventionSchema.index({ statut: 1 });

// Enforce at DB level that a technician can have at most one active mission
interventionSchema.index(
  { technicien: 1 },
  {
    unique: true,
    partialFilterExpression: {
      statut: { $in: [STATUTS.AFFECTEE, STATUTS.EN_COURS] },
      technicien: { $type: 'objectId' },
    },
    name: 'uniq_active_mission_per_technicien',
  }
);

const Intervention = mongoose.model('Intervention', interventionSchema);

module.exports = { Intervention, STATUTS, STATUT_VALUES };
