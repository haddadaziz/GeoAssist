const mongoose = require('mongoose');
const geoPointSchema = require('./geoPointSchema');

const ROLES = ['client', 'technicien'];

const userSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: [true, 'Le nom est requis.'],
      trim: true,
      minlength: [2, 'Le nom doit contenir au moins 2 caractères.'],
      maxlength: [100, 'Le nom ne peut pas dépasser 100 caractères.'],
    },
    email: {
      type: String,
      required: [true, "L'adresse email est requise."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Format email invalide.'],
    },
    motDePasse: {
      type: String,
      required: [true, 'Le mot de passe est requis.'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ROLES,
        message: 'Le rôle doit être "client" ou "technicien".',
      },
      required: [true, 'Le rôle est requis.'],
    },
    disponible: {
      type: Boolean,
      default: false,
    },
    position: {
      type: geoPointSchema,
      default: undefined,
    },
    positionMiseAJourLe: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ role: 1, disponible: 1 });

const User = mongoose.model('User', userSchema);

module.exports = { User, ROLES };
