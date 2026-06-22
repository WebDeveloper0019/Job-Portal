import "dotenv/config";
import dns from "dns";
import { createServer } from "http";

import app from "./app.js";
import connectDB from "./config/connectDB.js";
import { closeRedis, connectRedis } from "./config/redis.js";

dns.setDefaultResultOrder("ipv4first");

const PORT = process.env.PORT || 5000;

await connectDB();
await connectRedis();

const httpServer = createServer(app);

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

process.on("unhandledRejection", (error) => {
  console.error("Unhandled rejection:", error);
  httpServer.close(async () => {
    await closeRedis();
    process.exit(1);
  });
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
  process.exit(1);
});
