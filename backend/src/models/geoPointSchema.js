const mongoose = require('mongoose');

/**
 * Reusable GeoJSON Point sub-schema with strict [longitude, latitude] bounds validation.
 */
const geoPointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: {
        values: ['Point'],
        message: 'Le type GeoJSON doit être "Point".',
      },
      required: [true, 'Le type GeoJSON est requis.'],
      default: 'Point',
    },
    coordinates: {
      type: [Number],
      required: [true, 'Les coordonnées [longitude, latitude] sont requises.'],
      validate: {
        validator(coords) {
          if (!Array.isArray(coords) || coords.length !== 2) {
            return false;
          }
          const [lon, lat] = coords;
          if (typeof lon !== 'number' || typeof lat !== 'number') {
            return false;
          }
          if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
            return false;
          }
          return lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90;
        },
        message:
          'Les coordonnées doivent être un tableau [longitude, latitude] avec longitude ∈ [-180, 180] et latitude ∈ [-90, 90].',
      },
    },
  },
  { _id: false }
);

module.exports = geoPointSchema;
