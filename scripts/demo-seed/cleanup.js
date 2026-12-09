// Removes the demo data that seed.js added. DRY RUN BY DEFAULT: it only deletes with --write.
// Usage: node scripts/demo-seed/cleanup.js [--write]
//
// Demo users are the ones seed.js made: their email ends with @demo.glutenguard.test AND they have demoSeed: true.
// The email alone isn't enough, since anyone can sign up on the site with a demo-domain email. No request can set demoSeed.
// - Reviews are deleted only if seed.js added them (demoSeed: true) and their userName belongs to a demo user.
// - Another account that shares a demo userName keeps its own reviews, since those don't have the marker.
// Every delete is by the exact _ids found below, and also repeats the demo conditions, so nothing else can match.
const { demoEmailQuery, isDemoEmail, write, withDb, fail, modeBanner } = require('./common');

modeBanner();

withDb(async ({ users, reviews, photos }) => {
  const demoUsers = await users.find({ email: demoEmailQuery, demoSeed: true }, { projection: { email: 1, userName: 1, demoSeed: 1 } }).toArray();
  // Double check in plain JavaScript, so a mistake in the query above can't pull in a real user
  if (demoUsers.some((user) => !isDemoEmail(user.email) || user.demoSeed !== true)) {
    fail('the demo user query returned an account seed.js did not make');
  }
  // A user missing its userName would become a null in the query below and match reviews with no userName, so stop instead
  if (demoUsers.some((user) => typeof user.userName !== 'string' || !user.userName)) {
    fail('a demo user has no userName. Look at it by hand.');
  }
  const names = demoUsers.map((user) => user.userName);

  // Left alone, but worth knowing about
  const lookalikes = await users.find({ email: demoEmailQuery, demoSeed: { $ne: true } }, { projection: { userName: 1 } }).toArray();
  if (lookalikes.length) {
    console.log(`Note: skipping ${lookalikes.length} account(s) that use the demo email domain but were not made by seed.js:\n  - ${lookalikes.map((u) => u.userName).join('\n  - ')}\n`);
  }
  const sharedNames = await users.find({ userName: { $in: names }, demoSeed: { $ne: true } }, { projection: { userName: 1 } }).toArray();
  if (sharedNames.length) {
    console.log(`Note: these demo userNames also belong to accounts seed.js did not make. Their own reviews are kept; only the reviews seed.js added are deleted:\n  - ${sharedNames.map((u) => u.userName).join('\n  - ')}\n`);
  }

  const demoReviews = await reviews.find({ userName: { $in: names }, demoSeed: true }, { projection: { id: 1, userName: 1, restaurantId: 1, date: 1 } }).toArray();
  // Only real string ids, so a review missing its id can't turn into a query that matches photos with no reviewId
  const reviewIds = demoReviews.map((review) => review.id).filter((id) => typeof id === 'string' && id);
  const demoPhotos = await photos.find({ reviewId: { $in: reviewIds } }, { projection: { id: 1, reviewId: 1 } }).toArray();

  const verb = write ? 'Deleting' : 'Would delete';
  console.log(`${verb} ${demoUsers.length} demo users:`);
  demoUsers.forEach((user) => console.log(`  ${user.email}`));
  console.log(`${verb} ${demoReviews.length} reviews by those users:`);
  demoReviews.forEach((r) => console.log(`  ${r.date}  ${r.userName.padEnd(20)} ${r.restaurantId}  ${r.id}`));
  console.log(`${verb} ${demoPhotos.length} photos on those reviews:`);
  demoPhotos.forEach((p) => console.log(`  ${p.id} (review ${p.reviewId})`));

  if (!write) {
    console.log('\nDry run only. Nothing was deleted. Run again with --write to delete these.');
    return;
  }

  // Photos first, then reviews, then users, so a failure partway leaves no photo without its review.
  // Running cleanup again finishes the job.
  const photoResult = await photos.deleteMany({ _id: { $in: demoPhotos.map((p) => p._id) }, reviewId: { $in: reviewIds } });
  const reviewResult = await reviews.deleteMany({ _id: { $in: demoReviews.map((r) => r._id) }, userName: { $in: names }, demoSeed: true });
  const userResult = await users.deleteMany({ _id: { $in: demoUsers.map((u) => u._id) }, email: demoEmailQuery, demoSeed: true });
  console.log(`\nDeleted ${photoResult.deletedCount} photos, ${reviewResult.deletedCount} reviews, ${userResult.deletedCount} users`);
}).catch((ex) => {
  console.error(`Cleanup failed: ${ex.message}`);
  process.exit(1);
});
