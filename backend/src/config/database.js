const mongoose = require("mongoose");
const properties = require("./properties");

const connectDatabase = async () => {
  const { MONGODB_URI } = process.env;

  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  await mongoose.connect(MONGODB_URI);
  console.log(properties.messages.mongoConnected);

  // Phone, email and Aadhaar were unique before. Duplicates are now decided
  // by the match score, so old unique indexes must be replaced.
  const Beneficiary = require("../models/Beneficiary");
  await Beneficiary.syncIndexes();
};

module.exports = {
  connectDatabase,
};
