const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const { seedDatabase } = require('./seedData');

async function main() {
  try {
    await connectDB(env.mongoUri);
    const result = await seedDatabase({ clearExisting: true });
    console.log(
      `Seed terminé : ${result.users.length} utilisateurs, ${result.secteurs.length} secteurs, ${result.sites.length} sites, ${result.interventions.length} interventions.`
    );
    console.log('Comptes de test :');
    console.log('  Client 1    : client1@geoassist.fr / Client123!');
    console.log('  Client 2    : client2@geoassist.fr / Client123!');
    console.log('  Technicien 1: tech1@geoassist.fr / Tech123! (disponible, Paris)');
    console.log('  Technicien 2: tech2@geoassist.fr / Tech123! (indisponible, mission active)');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Erreur lors du seed :', error);
    process.exit(1);
  }
}

main();
