import mongoose from "mongoose";
import dns from "dns";

if (process.env.NODE_ENV !== "production") {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

dns.setDefaultResultOrder("ipv4first");

const getPositiveNumber = (name, fallback) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

const dbConnection = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
      throw new Error("MONGO_URI is missing in .env");
    }

    await mongoose.connect(mongoUri.trim(), {
      autoIndex: process.env.NODE_ENV !== "production",
      maxPoolSize: getPositiveNumber("MONGO_MAX_POOL_SIZE", 50),
      minPoolSize: getPositiveNumber("MONGO_MIN_POOL_SIZE", 5),
      serverSelectionTimeoutMS: getPositiveNumber(
        "MONGO_SERVER_SELECTION_TIMEOUT_MS",
        10000
      ),
      socketTimeoutMS: getPositiveNumber("MONGO_SOCKET_TIMEOUT_MS", 45000),
      maxIdleTimeMS: getPositiveNumber("MONGO_MAX_IDLE_TIME_MS", 60000),
    });

    console.log("MongoDB Connected");
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
};

export default dbConnection;
