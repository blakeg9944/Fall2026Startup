// Puts the users, reviews, and photos collections back to a backup made by backup.js. DRY RUN BY DEFAULT.
// Usage: node scripts/demo-seed/restore.js <backup folder> [--write]
// With --write, each collection is emptied and refilled from the backup, so anything added since the backup is lost.
// The live site uses this same database, so reviews posted on the site after the backup disappear too.
const fs = require('fs');
const path = require('path');
const { BSON, write, positionalArgs, withDb, fail, modeBanner } = require('./common');

const names = ['users', 'reviews', 'photos'];

const [folderArg] = positionalArgs();
if (!folderArg) {
  fail('give the backup folder, for example: node scripts/demo-seed/restore.js scripts/demo-seed/backups/2026-12-09T18-30-00-000Z');
}
const folder = path.resolve(folderArg);

// Read and parse all three files before touching the database, so a missing or broken file stops everything
const backup = {};
for (const name of names) {
  const file = path.join(folder, `${name}.json`);
  try {
    backup[name] = BSON.EJSON.parse(fs.readFileSync(file, 'utf8'), { relaxed: false });
  } catch (ex) {
    fail(`could not read ${file}: ${ex.message}`);
  }
  if (!Array.isArray(backup[name])) fail(`${file} is not a list of documents`);
}

modeBanner();
console.log(`Backup: ${folder}\n`);

withDb(async (collections) => {
  console.log('collection   now in DB   in backup');
  for (const name of names) {
    const current = await collections[name].countDocuments();
    console.log(`${name.padEnd(12)} ${String(current).padStart(9)}   ${String(backup[name].length).padStart(9)}`);
  }

  if (!write) {
    console.log('\nDry run only. Nothing was changed. Run again with --write to replace these collections with the backup.');
    return;
  }

  // Indexes (like the unique email index) belong to the collection, not its documents, so deleteMany keeps them
  for (const name of names) {
    const removed = await collections[name].deleteMany({});
    const added = backup[name].length ? (await collections[name].insertMany(backup[name])).insertedCount : 0;
    console.log(`${name}: removed ${removed.deletedCount}, restored ${added}`);
  }
}).catch((ex) => {
  console.error(`Restore failed: ${ex.message}`);
  process.exit(1);
});
