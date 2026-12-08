const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the configured URI.
 * @param {string} mongoUri
 */
async function connectDB(mongoUri) {
  const conn = await mongoose.connect(mongoUri);
  return conn;
}

module.exports = { connectDB };
