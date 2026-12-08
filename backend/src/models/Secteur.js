const mongoose = require('mongoose');

const secteurSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Le code secteur est requis.'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Le code secteur doit contenir au moins 2 caractères.'],
      maxlength: [20, 'Le code secteur ne peut pas dépasser 20 caractères.'],
    },
    nom: {
      type: String,
      required: [true, 'Le nom du secteur est requis.'],
      trim: true,
      minlength: [2, 'Le nom du secteur doit contenir au moins 2 caractères.'],
      maxlength: [100, 'Le nom du secteur ne peut pas dépasser 100 caractères.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'La description ne peut pas dépasser 300 caractères.'],
      default: '',
    },
    actif: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

secteurSchema.index({ actif: 1 });

const Secteur = mongoose.model('Secteur', secteurSchema);

module.exports = { Secteur };
