import "dotenv/config";
import app from "./app.js";
import { prisma } from "./config/database.js";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Connect to PostgreSQL
    await prisma.$connect();

    console.log("Connected to PostgreSQL successfully!");

    // Start Express server
    app.listen(PORT, () => {
      console.log(`BAUExpress API running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Failed to start server:", error);

    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();