const dotenv = require("dotenv");

dotenv.config();

const app = require("./src/app");
const { connectDatabase } = require("./src/config/database");
const properties = require("./src/config/properties");

const PORT = properties.server.port;

const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server", error);
    process.exit(1);
  }
};

startServer();
