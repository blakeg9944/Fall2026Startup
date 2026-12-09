// Saves a copy of the users, reviews, and photos collections. Read-only: it never changes the database.
// Usage: node scripts/demo-seed/backup.js [--out <dir>]
// Each run makes a new folder named for the current time, holding users.json, reviews.json, and photos.json.
// The files are Extended JSON (EJSON), so ObjectIds and the photo bytes come back exactly as they were in restore.js.
// They contain password hashes, which is why backups/ is gitignored.
const fs = require('fs');
const path = require('path');
const { BSON, argValue, withDb } = require('./common');

const outRoot = path.resolve(argValue('--out') ?? path.join(__dirname, 'backups'));
// Colons aren't allowed in folder names everywhere, so 2026-12-09T18:30:00.000Z becomes 2026-12-09T18-30-00-000Z
const folder = path.join(outRoot, new Date().toISOString().replace(/[:.]/g, '-'));

withDb(async (collections) => {
  // Only the owner can read the backup, since it holds password hashes
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  for (const [name, collection] of Object.entries(collections)) {
    const docs = await collection.find({}).toArray();
    // relaxed: false keeps exact types, such as numbers staying ints and binary data staying binary
    fs.writeFileSync(path.join(folder, `${name}.json`), BSON.EJSON.stringify(docs, null, 2, { relaxed: false }), { mode: 0o600 });
    console.log(`${name}: ${docs.length} documents`);
  }
  console.log(`\nBackup saved to ${folder}`);
}).catch((ex) => {
  console.error(`Backup failed: ${ex.message}`);
  process.exit(1);
});
