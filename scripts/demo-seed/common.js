// Shared setup for the demo-seed scripts: the database connection, argument parsing, and the demo email rule.
// The packages come from service/node_modules so these scripts don't need their own npm install.
const path = require('path');
const { createRequire } = require('module');

// Resolves packages as if from service/index.js, which respects each package's own entry points
const serviceDir = path.join(__dirname, '..', '..', 'service');
const serviceRequire = createRequire(path.join(serviceDir, 'index.js'));

const { MongoClient, BSON } = serviceRequire('mongodb');
const config = require(path.join(serviceDir, 'dbConfig.json'));

// Same connection string and database name as service/database.js.
// This is the SAME database the live site uses.
const url = `mongodb+srv://${config.userName}:${config.password}@${config.hostname}`;
// GLUTENGUARD_DB points the scripts at another database, the same way it does for service/database.js
const dbName = process.env.GLUTENGUARD_DB || 'glutenguard';

// Every demo account's email ends with this. .test is a reserved top-level domain, so no one can receive mail there,
// but the site doesn't verify emails, so anyone can still sign up with one. That is why the email alone never marks a demo account.
const demoDomain = '@demo.glutenguard.test';
const isDemoEmail = (email) => typeof email === 'string' && email.endsWith(demoDomain);
// Matches the same emails inside a MongoDB query
const demoEmailQuery = { $regex: /@demo\.glutenguard\.test$/ };

// seed.js also sets demoSeed: true on every user and review it adds, and cleanup.js only deletes documents that have it.
// No request to the site can set that field: createUser and POST /reviews build documents from fixed fields,
// and PUT /reviews/:id only $sets the fields pickReviewFields returns.

// Nothing is written unless --write is on the command line
const write = process.argv.includes('--write');

// The value after a flag, such as --data <path>, or undefined
function argValue(flag) {
  const i = process.argv.indexOf(flag);
  if (i === -1) return undefined;
  const value = process.argv[i + 1];
  if (!value || value.startsWith('--')) {
    fail(`${flag} needs a value`);
  }
  return value;
}

// Arguments that are not flags or flag values, such as restore.js's backup folder
function positionalArgs(flagsWithValues = []) {
  const args = process.argv.slice(2);
  return args.filter((arg, i) => !arg.startsWith('--') && !flagsWithValues.includes(args[i - 1]));
}

async function withDb(work) {
  const client = new MongoClient(url);
  try {
    await client.connect();
    const db = client.db(dbName);
    await work({
      users: db.collection('users'),
      reviews: db.collection('reviews'),
      photos: db.collection('photos'),
    });
  } finally {
    await client.close();
  }
}

function fail(message) {
  console.error(`\nABORTED: ${message}`);
  console.error('Nothing was written.');
  process.exit(1);
}

function modeBanner() {
  console.log(write ? 'MODE: WRITE (changes will be made to the shared database)' : 'MODE: DRY RUN (read-only, add --write to make changes)');
  console.log(`Database: ${dbName} on ${config.hostname}\n`);
}

module.exports = { serviceRequire, serviceDir, BSON, demoDomain, isDemoEmail, demoEmailQuery, write, argValue, positionalArgs, withDb, fail, modeBanner };
