import mongoose from "mongoose";

const unsupportedTransactionPatterns = [
  /transaction numbers are only allowed on a replica set member or mongos/i,
  /transactions are not supported/i,
  /transaction support is not available/i,
];

export const isMongoTransactionUnsupported = (error) => {
  const message = String(error?.message || "");
  return unsupportedTransactionPatterns.some((pattern) => pattern.test(message));
};

/**
 * Runs a unit of work in a MongoDB transaction. Local standalone MongoDB
 * installations do not support transactions, so callers must supply a
 * compensation-safe fallback that can be retried without duplicating effects.
 */
export const runMongoTransaction = async (
  transactionalWork,
  {
    fallbackWork,
    startSession = () => mongoose.startSession(),
    transactionOptions = {
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
      readPreference: "primary",
    },
  } = {}
) => {
  let session;
  try {
    session = await startSession();
    let result;
    await session.withTransaction(async () => {
      result = await transactionalWork(session);
    }, transactionOptions);
    return result;
  } catch (error) {
    if (fallbackWork && isMongoTransactionUnsupported(error)) {
      return fallbackWork();
    }
    throw error;
  } finally {
    await session?.endSession?.();
  }
};

export const sessionOptions = (session, options = {}) =>
  session ? { ...options, session } : options;

export const applySession = (query, session) =>
  session ? query.session(session) : query;
