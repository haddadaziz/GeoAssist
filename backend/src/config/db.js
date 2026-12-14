const mongoose = require('mongoose');

async function connectDB(mongoUri) {
  const conn = await mongoose.connect(mongoUri);
  return conn;
}

module.exports = { connectDB };
