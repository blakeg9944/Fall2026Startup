// Adds demo users and their reviews from data.json. DRY RUN BY DEFAULT: it only writes with --write.
// Usage: node scripts/demo-seed/seed.js [--data <path>] [--write]
// A dry run still connects (read-only) and runs every check, so it shows exactly what --write would do.
// It also looks up each restaurantId with Google Places (the same lookup the site uses) and prints the restaurant's name.
// Every user and review it adds gets demoSeed: true, which is what cleanup.js uses to find them again.
//
// data.json is { "users": [ { "userName": "..." } ],
//                "reviews": [ { restaurantId, userName, date, rating, fryer, grill, prep, menu, celiac, sensitive, staff, comments } ] }
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { serviceRequire, serviceDir, demoDomain, isDemoEmail, write, argValue, withDb, fail, modeBanner } = require('./common');
// The service's own Google helper, so a restaurantId counts as valid exactly when the site can show it
const { getPlaceDetails } = require(path.join(serviceDir, 'googlePlaces.js'));

const bcrypt = serviceRequire('bcryptjs');
const uuid = serviceRequire('uuid');

// Same limit as service/index.js
const maxCommentLength = 2000;

// Copied from service/index.js so seeded reviews follow exactly the same rules as ones posted through the site
function pickReviewFields(body) {
  const answers = ['yes', 'no', 'unsure'];
  const scores = [1, 2, 3, 4, 5];
  const { rating, fryer, grill, prep, menu, celiac, sensitive, staff, comments } = body ?? {};

  const valid = [fryer, grill, prep, menu, staff].every((answer) => answers.includes(answer)) && scores.includes(rating) && scores.includes(celiac) && scores.includes(sensitive) && typeof comments === 'string' && comments.length <= maxCommentLength;
  return valid ? { rating, fryer, grill, prep, menu, celiac, sensitive, staff, comments } : null;
}

// Names the fields pickReviewFields rejected, so the problem list says what to fix
function whyInvalid(review) {
  const bad = [];
  for (const field of ['fryer', 'grill', 'prep', 'menu', 'staff']) {
    if (!['yes', 'no', 'unsure'].includes(review?.[field])) bad.push(`${field} must be yes, no, or unsure`);
  }
  for (const field of ['rating', 'celiac', 'sensitive']) {
    if (![1, 2, 3, 4, 5].includes(review?.[field])) bad.push(`${field} must be a whole number 1-5`);
  }
  if (typeof review?.comments !== 'string') bad.push('comments must be a string');
  else if (review.comments.length > maxCommentLength) bad.push(`comments is ${review.comments.length} characters, over ${maxCommentLength}`);
  return bad.join('; ');
}

// YYYY-MM-DD in this computer's time zone, the same way the service dates new reviews
function today() {
  return new Date().toLocaleDateString('en-CA');
}

// True for a real calendar date like 2026-02-28, false for 2026-02-30
function isRealDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
}

// ---------- Read and check data.json (no database needed) ----------

const dataPath = path.resolve(argValue('--data') ?? path.join(__dirname, 'data.json'));
let data;
try {
  data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
} catch (ex) {
  fail(`Could not read ${dataPath}: ${ex.message}`);
}

const problems = [];
const demoUsers = Array.isArray(data.users) ? data.users : [];
const demoReviews = Array.isArray(data.reviews) ? data.reviews : [];
if (!Array.isArray(data.users) || !Array.isArray(data.reviews)) problems.push('data must have a "users" array and a "reviews" array');

// The service makes userName from a lowercased email, so a demo userName must already look like that
const userNames = new Set();
demoUsers.forEach((user, i) => {
  const name = user?.userName;
  if (typeof name !== 'string' || !/^[a-z0-9._-]+$/.test(name)) {
    problems.push(`users[${i}]: userName must be lowercase letters, digits, dot, underscore, or dash (got ${JSON.stringify(name)})`);
  } else if (userNames.has(name)) {
    problems.push(`users[${i}]: userName "${name}" is listed twice`);
  } else {
    userNames.add(name);
  }
});

const seen = new Set();
const newReviews = [];
demoReviews.forEach((review, i) => {
  const where = `reviews[${i}]`;
  const fields = pickReviewFields(review);
  if (!fields) problems.push(`${where}: fails the site's review rules: ${whyInvalid(review)}`);
  const { restaurantId, userName, date } = review ?? {};
  if (typeof restaurantId !== 'string' || !restaurantId) problems.push(`${where}: restaurantId must be a non-empty string`);
  if (typeof date !== 'string' || !isRealDate(date)) problems.push(`${where}: date must be a real YYYY-MM-DD date (got ${JSON.stringify(date)})`);
  else if (date > today()) problems.push(`${where}: date ${date} is in the future`);
  if (!userNames.has(userName)) problems.push(`${where}: userName ${JSON.stringify(userName)} is not in users`);
  // One demo review per person per restaurant, so the demo doesn't look padded
  const pair = `${restaurantId}|${userName}`;
  if (seen.has(pair)) problems.push(`${where}: ${userName} already has a review for ${restaurantId}`);
  seen.add(pair);
  if (fields) newReviews.push({ ...fields, id: uuid.v4(), restaurantId, userName, date, photos: [], demoSeed: true });
});

modeBanner();
console.log(`Data file: ${dataPath}`);
console.log(`${userNames.size} demo users, ${demoReviews.length} reviews\n`);
if (problems.length) {
  fail(`data has ${problems.length} problem(s):\n  - ${problems.join('\n  - ')}`);
}

// ---------- Check the database, then write ----------

withDb(async ({ users, reviews }) => {
  const names = [...userNames];
  const emails = names.map((name) => `${name}${demoDomain}`);

  // The site only shows reviews for places Google knows, so a mistyped id would make a review that Browse never counts
  console.log('Restaurants:');
  for (const id of new Set(newReviews.map((review) => review.restaurantId))) {
    const place = await getPlaceDetails(id);
    if (!place) {
      fail(`restaurantId ${id} is not a Google place the site can show. Check it for typos.`);
    }
    console.log(`  ${id} = ${place.name}, ${place.address}`);
  }
  console.log('');

  // Reviews belong to whoever has the userName, so a demo user must never share a name (or an email) with another account
  const owners = await users.find({ $or: [{ userName: { $in: names } }, { email: { $in: emails } }] }, { projection: { email: 1, userName: 1, demoSeed: 1 } }).toArray();
  const notSeeded = owners.filter((user) => user.demoSeed !== true);
  if (notSeeded.length) {
    // Anyone can sign up with a demo-domain email, so one without the marker is someone else's account, not leftover demo data
    const describe = (user) => (isDemoEmail(user.email) ? `${user.userName} (uses the demo email domain but was not created by seed.js. Look at it by hand)` : user.userName);
    fail(`these demo userNames already belong to accounts seed.js did not create, so their reviews would look like those people wrote them:\n  - ${notSeeded.map(describe).join('\n  - ')}`);
  }
  if (owners.length) {
    fail(`${owners.length} demo user(s) from an earlier seed already exist (${owners.map((u) => u.email).join(', ')}). Run cleanup.js --write first.`);
  }
  const existingReviews = await reviews.countDocuments({ userName: { $in: names } });
  if (existingReviews) {
    fail(`${existingReviews} review(s) in the database already use a demo userName. Run cleanup.js first, or pick other names.`);
  }

  console.log('All checks passed.');
  console.log(`Would add ${names.length} users: ${names.join(', ')}`);
  console.log(`Would add ${newReviews.length} reviews:`);
  for (const r of newReviews) {
    console.log(`  ${r.date}  ${r.userName.padEnd(20)} ${r.restaurantId}  rating ${r.rating}`);
  }

  if (!write) {
    console.log('\nDry run only. Nothing was written. Run again with --write to add them.');
    return;
  }

  // Each demo account gets a random password that is hashed and then forgotten, so nobody can log in as it.
  // There is no token, so it has no session either.
  const newUsers = await Promise.all(
    names.map(async (userName) => ({
      email: `${userName}${demoDomain}`,
      userName,
      password: await bcrypt.hash(crypto.randomBytes(32).toString('base64'), 10),
      demoSeed: true,
    }))
  );
  const userResult = await users.insertMany(newUsers);
  console.log(`\nInserted ${userResult.insertedCount} users`);
  try {
    // insertMany adds _id to the objects it is given, which is fine here since they aren't sent anywhere
    const reviewResult = await reviews.insertMany(newReviews);
    console.log(`Inserted ${reviewResult.insertedCount} reviews`);
  } catch (ex) {
    // Not fail(), because the users WERE written
    console.error(`\nERROR: users were added but inserting reviews failed (${ex.message}).`);
    console.error('Run cleanup.js --write to remove the partial demo data.');
    process.exit(1);
  }
}).catch((ex) => {
  console.error(`Seed failed: ${ex.message}`);
  process.exit(1);
});
