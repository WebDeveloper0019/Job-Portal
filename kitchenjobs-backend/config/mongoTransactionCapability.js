import mongoose from "mongoose";

let transactionCapabilityReady = false;

export const isMongoTransactionReady = () => transactionCapabilityReady;

export const validateMongoTransactionCapability = async ({
  connection = mongoose.connection,
  required = process.env.NODE_ENV === "production",
} = {}) => {
  if (!connection?.db || connection.readyState !== 1) {
    transactionCapabilityReady = false;
    throw new Error("MongoDB must be connected before transaction capability is checked.");
  }

  const hello = await connection.db.admin().command({ hello: 1 });
  const supported = Boolean(hello?.setName || hello?.msg === "isdbgrid");
  transactionCapabilityReady = supported;

  if (required && !supported) {
    throw new Error(
      "Production requires a MongoDB replica set or mongos because billing and entitlement changes use transactions."
    );
  }

  return {
    supported,
    topology: hello?.msg === "isdbgrid" ? "sharded" : hello?.setName ? "replica_set" : "standalone",
  };
};

export const resetMongoTransactionCapabilityForTests = () => {
  transactionCapabilityReady = false;
};
