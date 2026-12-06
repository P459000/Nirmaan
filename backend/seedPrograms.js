const dotenv = require("dotenv");

dotenv.config();

const mongoose = require("mongoose");
const { connectDatabase } = require("./src/config/database");
const { seedPrograms } = require("./src/services/programService");

const run = async () => {
  try {
    await connectDatabase();
    const seededCount = await seedPrograms();

    console.log(`Seeded ${seededCount} programmes successfully`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Failed to seed programmes", error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

run();
