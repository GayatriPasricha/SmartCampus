require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { EJSON } = require('bson');

async function runBackupAndRestoreTest() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const client = mongoose.connection.getClient();
  const db = mongoose.connection.db;

  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(__dirname, '..', 'backups', `pre_phase1_${ts}`);
  fs.mkdirSync(backupDir, { recursive: true });

  const collections = (await db.listCollections().toArray())
    .map((c) => c.name)
    .sort();

  const manifest = {
    createdAt: new Date().toISOString(),
    sourceDatabase: db.databaseName,
    collections: {},
  };

  for (const name of collections) {
    const docs = await db.collection(name).find({}).sort({ _id: 1 }).toArray();
    const serialized = EJSON.stringify(docs, null, 2);
    const filePath = path.join(backupDir, `${name}.ejson.json`);
    fs.writeFileSync(filePath, serialized, 'utf8');
    const sha256 = crypto.createHash('sha256').update(serialized).digest('hex');
    manifest.collections[name] = { count: docs.length, sha256 };
  }

  fs.writeFileSync(
    path.join(backupDir, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8'
  );
  console.log('Backup written to:', backupDir);

  // Real restoration test into a separate temporary database
  const testDbName = `${db.databaseName}_restore_test`;
  const testDb = client.db(testDbName);
  await testDb.dropDatabase();

  for (const name of collections) {
    const raw = fs.readFileSync(path.join(backupDir, `${name}.ejson.json`), 'utf8');
    const docs = EJSON.parse(raw);
    if (docs.length > 0) {
      await testDb.collection(name).insertMany(docs);
    }
    const restoredCount = await testDb.collection(name).countDocuments();
    const expectedCount = manifest.collections[name].count;
    if (restoredCount !== expectedCount) {
      throw new Error(
        `Restore verification failed for ${name}: expected ${expectedCount}, got ${restoredCount}`
      );
    }
  }

  await testDb.dropDatabase();
  console.log('Restore verification passed in separate DB:', testDbName, '(dropped after verification)');

  await mongoose.disconnect();
  return backupDir;
}

if (require.main === module) {
  runBackupAndRestoreTest().catch((err) => {
    console.error('Backup/Restore test failed:', err);
    process.exit(1);
  });
}

module.exports = { runBackupAndRestoreTest };
