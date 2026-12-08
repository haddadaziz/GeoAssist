const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');

async function startServer() {
  try {
    await connectDB(env.mongoUri);
    console.log('MongoDB connecté');
    app.listen(env.port, () => {
      console.log(`API GeoAssist démarrée sur http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Échec du démarrage du serveur :', error.message);
    process.exit(1);
  }
}

startServer();
