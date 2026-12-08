const mongoose = require('mongoose');

let cachedSupportsTransactions = null;

/**
 * Detects at runtime whether the connected MongoDB topology supports multi-document ACID transactions.
 * Only Replica Set or mongos topologies support transactions.
 */
async function supportsTransactions() {
  if (cachedSupportsTransactions !== null) return cachedSupportsTransactions;
  try {
    const admin = mongoose.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    cachedSupportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    cachedSupportsTransactions = false;
  }
  return cachedSupportsTransactions;
}

/**
 * Runs work(sessionOrNull) inside a MongoDB ACID transaction when supported by the topology;
 * otherwise runs work(null) on Standalone without claiming ACID guarantees.
 */
async function withOptionalTransaction(work) {
  const canTx = await supportsTransactions();
  if (!canTx) {
    return work(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

module.exports = {
  supportsTransactions,
  withOptionalTransaction,
};
