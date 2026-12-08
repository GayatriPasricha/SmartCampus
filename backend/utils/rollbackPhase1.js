require('dotenv').config();
const fs = require('fs');
const mongoose = require('mongoose');

async function runRollback(auditFilePath) {
  if (!auditFilePath || !fs.existsSync(auditFilePath)) {
    throw new Error('Provide a valid migration_audit_*.json file path.');
  }
  const entries = JSON.parse(fs.readFileSync(auditFilePath, 'utf8'));
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;

  let reverted = 0;
  for (const entry of entries) {
    const unsetObj = {};
    for (const f of entry.addedFields) {
      if (f === 'subjects.subject') continue;
      unsetObj[f] = '';
    }
    if (Object.keys(unsetObj).length > 0) {
      await db
        .collection(entry.collection)
        .updateOne({ _id: new mongoose.Types.ObjectId(entry._id) }, { $unset: unsetObj });
      reverted += 1;
    }
  }

  console.log(`Rolled back ${reverted} document updates from ${auditFilePath}.`);
  await mongoose.disconnect();
}

if (require.main === module) {
  runRollback(process.argv[2]).catch((err) => {
    console.error('Rollback failed:', err);
    process.exit(1);
  });
}

module.exports = { runRollback };
