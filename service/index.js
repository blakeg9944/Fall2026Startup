const express = require('express');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const uuid = require('uuid');
const googleConfig = require('./googleConfig.json');
const { searchPlaces, getPlaceDetails } = require('./googlePlaces');
const multer = require('multer');
const { connect, users, reviews, photos } = require('./database');
const { peerProxy, broadcast } = require('./peerProxy');
const { analysisAvailable, streamDishAnalysis } = require('./dishAnalysis');

// The Google key stays on the server. It is gitignored like dbConfig.json, and the browser only ever talks to /api/places.
// Warn at startup so a missing key shows up in the logs right away instead of as a failed search later.
if (!googleConfig.apiKey || googleConfig.apiKey.startsWith('PASTE_')) {
  console.log('Warning: service/googleConfig.json has no Google API key, so place searches will fail');
}

const app = express();

// Accounts live in the users collection (see database.js).
// Each user is { email, userName, password (bcrypt hash), token }

// Reviews live in the reviews collection (see database.js), which starts empty.
// Each review is { id, restaurantId, userName, date, rating, fryer, grill, prep, menu, celiac, sensitive, staff, comments, photos }

// Every read leaves out MongoDB's own _id field, since reviews already have their own id
const hideMongoId = { projection: { _id: 0 } };

const authCookieName = 'token';

// Longest comment a review can have, so one request can't store an enormous string
const maxCommentLength = 2000;

// Largest photo accepted, so one upload can't fill the database
const maxPhotoBytes = 2 * 1024 * 1024;

// Uploads are held in memory just long enough to check them and save them in the database.
// files: 1 and fields: 0 refuse anything beyond the one photo.
const uploadPhoto = multer({ storage: multer.memoryStorage(), limits: { fileSize: maxPhotoBytes, files: 1, fields: 0 } }).single('photo');

// multer reports problems through a callback. This turns it into a promise so the route can use await,
// and so a failure further down the route is caught by Express instead of crashing the service.
function receivePhoto(req, res) {
  return new Promise((resolve, reject) => uploadPhoto(req, res, (err) => (err ? reject(err) : resolve())));
}

// The deployment runs the service on port 4000. A port can be passed on the command line to override it.
const port = process.argv.length > 2 ? process.argv[2] : 4000;

// Parse JSON request bodies into req.body
app.use(express.json());

// Parse the auth cookie into req.cookies
app.use(cookieParser());

// Serve the built React frontend. After deployment the bundle lives in the public directory.
app.use(express.static('public'));

// All service endpoints live under /api so the frontend (and Vite's proxy) can tell them apart from static files
const apiRouter = express.Router();
app.use('/api', apiRouter);

// Create a new account and log it in
apiRouter.post('/auth/create', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).send({ msg: 'Email and password are required' });
  }
  if (await findUser('email', email)) {
    return res.status(409).send({ msg: 'An account with that email already exists. Try logging in.' });
  }

  let user;
  try {
    user = await createUser(email, password);
  } catch (ex) {
    // Two signups with the same email can both pass the findUser check above, and the unique index rejects the second insert.
    // 11000 is MongoDB's duplicate key error code, so that case gets the same answer as the check. Anything else is a real failure.
    if (ex.code === 11000) {
      return res.status(409).send({ msg: 'An account with that email already exists. Try logging in.' });
    }
    throw ex;
  }
  setAuthCookie(res, user.token);
  res.send({ userName: user.userName });
});

// Log in an existing account
apiRouter.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = email ? await findUser('email', email) : null;
  // The same message for an unknown email and a wrong password, so the response doesn't reveal which emails have accounts
  if (!user || !(await bcrypt.compare(password ?? '', user.password))) {
    return res.status(401).send({ msg: 'Invalid email or password.' });
  }

  // A fresh token on every login means old tokens stop working
  const token = uuid.v4();
  await users.updateOne({ email: user.email }, { $set: { token } });
  setAuthCookie(res, token);
  res.send({ userName: user.userName });
});

// Log out by forgetting the token and clearing the cookie
apiRouter.delete('/auth/logout', async (req, res) => {
  const user = await findUser('token', req.cookies[authCookieName]);
  if (user) {
    await users.updateOne({ email: user.email }, { $unset: { token: '' } });
  }
  // clearCookie must use the same path the cookie was set with, or the browser keeps it
  res.clearCookie(authCookieName, { path: authCookieOptions.path });
  res.status(204).end();
});

// Middleware for endpoints that need a logged in user.
// It looks up the user that owns the cookie's token and rejects the request if there isn't one.
async function verifyAuth(req, res, next) {
  const user = await findUser('token', req.cookies[authCookieName]);
  if (!user) {
    return res.status(401).send({ msg: 'Unauthorized' });
  }
  req.user = user;
  next();
}

// Tells the frontend who is logged in, so a page refresh can restore the session from the cookie
apiRouter.get('/auth/me', verifyAuth, (req, res) => {
  res.send({ userName: req.user.userName });
});

// Searches Google Places for restaurants. Each result is { id, name, address, location }.
// GET /api/places?q=text. Google can't list every place, so a missing q returns an empty list.
apiRouter.get('/places', async (req, res) => {
  const text = (req.query.q ?? '').toString().trim();
  if (!text) {
    return res.send([]);
  }
  try {
    res.send(await searchPlaces(text));
  } catch (ex) {
    // The details go to the logs only, because they can mention the key setup
    console.log(ex.message);
    res.status(502).send({ msg: 'Place search is unavailable right now' });
  }
});

// One restaurant by Google place ID: { id, name, address, location, hours }
apiRouter.get('/places/:id', async (req, res) => {
  try {
    const place = await getPlaceDetails(req.params.id);
    if (!place) {
      return res.status(404).send({ msg: 'Place not found' });
    }
    res.send(place);
  } catch (ex) {
    console.log(ex.message);
    res.status(502).send({ msg: 'Place details are unavailable right now' });
  }
});

// Anyone can read reviews. Optional filters: ?restaurantId=... or ?userName=...
apiRouter.get('/reviews', async (req, res) => {
  // Only plain strings go into the query, so a repeated or nested query parameter can't smuggle in an operator
  const query = {};
  for (const field of ['restaurantId', 'userName']) {
    if (typeof req.query[field] === 'string' && req.query[field]) {
      query[field] = req.query[field];
    }
  }
  res.send(await reviews.find(query, hideMongoId).toArray());
});

apiRouter.get('/reviews/:id', async (req, res) => {
  const review = await reviews.findOne({ id: req.params.id }, hideMongoId);
  if (!review) {
    return res.status(404).send({ msg: 'Review not found' });
  }
  res.send(review);
});

// Everyone can see a photo, because reviews are public. The id is a random UUID that is new for every upload,
// so a browser can keep its copy forever. Replacing a photo gives the review a different URL.
apiRouter.get('/photos/:id', async (req, res) => {
  const photo = await photos.findOne({ id: req.params.id });
  if (!photo) {
    return res.status(404).send({ msg: 'Photo not found' });
  }
  res.set({
    'Content-Type': photo.contentType,
    'Cache-Control': 'public, max-age=31536000, immutable',
    // The bytes are checked on upload, and these headers make the browser treat them only as an image even if one slips through
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
  });
  res.send(Buffer.from(photo.data.value()));
});

// Writing reviews requires a logged in user. The author comes from the token, never from the request body.
apiRouter.post('/reviews', verifyAuth, async (req, res) => {
  const fields = pickReviewFields(req.body);
  if (!fields || typeof req.body.restaurantId !== 'string' || !req.body.restaurantId) {
    return res.status(400).send({ msg: 'Invalid review' });
  }

  const review = {
    ...fields,
    id: uuid.v4(),
    restaurantId: req.body.restaurantId,
    userName: req.user.userName,
    date: today(),
    photos: [],
  };
  // insertOne adds an _id to the object it is given, so send back a copy that doesn't have one
  await reviews.insertOne({ ...review });
  // Reviews are public, so every connected browser gets the whole review. The browsers decide which ones they care about.
  broadcast({ type: 'review', action: 'created', review });
  res.send(review);
});

// Only the author can edit or delete a review
apiRouter.put('/reviews/:id', verifyAuth, async (req, res) => {
  const review = await reviews.findOne({ id: req.params.id }, hideMongoId);
  if (!review) {
    return res.status(404).send({ msg: 'Review not found' });
  }
  if (review.userName !== req.user.userName) {
    return res.status(403).send({ msg: 'You can only edit your own reviews' });
  }
  const fields = pickReviewFields(req.body);
  if (!fields) {
    return res.status(400).send({ msg: 'Invalid review' });
  }

  await reviews.updateOne({ id: review.id }, { $set: fields });
  const updated = { ...review, ...fields };
  broadcast({ type: 'review', action: 'updated', review: updated });
  res.send(updated);
});

apiRouter.delete('/reviews/:id', verifyAuth, async (req, res) => {
  const review = await reviews.findOne({ id: req.params.id }, hideMongoId);
  if (!review) {
    return res.status(404).send({ msg: 'Review not found' });
  }
  if (review.userName !== req.user.userName) {
    return res.status(403).send({ msg: 'You can only delete your own reviews' });
  }

  await reviews.deleteOne({ id: review.id });
  // A review's photo goes with it
  await photos.deleteMany({ reviewId: review.id });
  broadcast({ type: 'review', action: 'deleted', review });
  res.status(204).end();
});

// Attach one photo to a review, replacing the one it has. Only the review's author can do this.
// The request is multipart/form-data with the image in a field named photo.
apiRouter.put('/reviews/:id/photo', verifyAuth, async (req, res) => {
  const review = await reviews.findOne({ id: req.params.id }, hideMongoId);
  if (!review) {
    return res.status(404).send({ msg: 'Review not found' });
  }
  if (review.userName !== req.user.userName) {
    return res.status(403).send({ msg: 'You can only add photos to your own reviews' });
  }

  try {
    await receivePhoto(req, res);
  } catch (err) {
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    return res.status(tooBig ? 413 : 400).send({ msg: tooBig ? 'That photo is too large. The limit is 2 MB.' : 'Could not read that upload.' });
  }
  if (!req.file) {
    return res.status(400).send({ msg: 'Choose a photo to upload.' });
  }
  // The type comes from the file's own first bytes. The name and Content-Type the browser sent are just claims.
  const contentType = imageType(req.file.buffer);
  if (!contentType) {
    return res.status(415).send({ msg: 'Photos must be JPEG, PNG, or WebP images.' });
  }

  const photo = { id: uuid.v4(), reviewId: review.id, contentType, data: req.file.buffer };
  await photos.insertOne(photo);
  const update = { photos: [{ src: `/api/photos/${photo.id}`, alt: `Photo from ${review.userName}'s review` }] };
  await reviews.updateOne({ id: review.id }, { $set: update });
  // The old photo is removed only after the review points at the new one
  await photos.deleteMany({ reviewId: review.id, id: { $ne: photo.id } });

  const updated = { ...review, ...update };
  broadcast({ type: 'review', action: 'updated', review: updated });
  res.send(updated);
});

// Remove a review's photo. Only the author can.
apiRouter.delete('/reviews/:id/photo', verifyAuth, async (req, res) => {
  const review = await reviews.findOne({ id: req.params.id }, hideMongoId);
  if (!review) {
    return res.status(404).send({ msg: 'Review not found' });
  }
  if (review.userName !== req.user.userName) {
    return res.status(403).send({ msg: 'You can only remove photos from your own reviews' });
  }

  await reviews.updateOne({ id: review.id }, { $set: { photos: [] } });
  await photos.deleteMany({ reviewId: review.id });
  broadcast({ type: 'review', action: 'updated', review: { ...review, photos: [] } });
  res.status(204).end();
});

// Asks an AI model where gluten could hide in a photo of a dish or menu. The photo isn't saved, so this works before a review exists.
// Logged in users only, since every call costs money. The request is multipart/form-data with the image in a field named photo,
// checked the same way as review photos. The answer is plain text streamed as the model writes it, so the page can show it live.
apiRouter.post('/analyze-photo', verifyAuth, async (req, res) => {
  if (!analysisAvailable()) {
    return res.status(503).send({ msg: 'Photo analysis is not set up on this server.' });
  }
  try {
    await receivePhoto(req, res);
  } catch (err) {
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    return res.status(tooBig ? 413 : 400).send({ msg: tooBig ? 'That photo is too large. The limit is 2 MB.' : 'Could not read that upload.' });
  }
  if (!req.file) {
    return res.status(400).send({ msg: 'Choose a photo to analyze.' });
  }
  const contentType = imageType(req.file.buffer);
  if (!contentType) {
    return res.status(415).send({ msg: 'Photos must be JPEG, PNG, or WebP images.' });
  }

  const stream = streamDishAnalysis(req.file.buffer, contentType);
  // Stop paying for an answer nobody is waiting for, such as when the user leaves the page
  res.on('close', () => {
    if (!res.writableEnded) stream.abort();
  });
  // The first piece of text sends the headers. Until then a failure can still be answered with a normal error.
  function send(text) {
    if (!res.headersSent) {
      res.set({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    }
    res.write(text);
  }
  stream.on('response.output_text.delta', (event) => send(event.delta));
  // If the model declines, its explanation streams as a refusal instead of normal text. Show it either way.
  stream.on('response.refusal.delta', (event) => send(event.delta));

  try {
    const response = await stream.finalResponse();
    if (response.status === 'incomplete') {
      send('\n\nThe answer was cut short. Try again in a moment.');
    }
    res.end();
  } catch (ex) {
    if (stream.aborted) return;
    // The details go to the logs only, because they can mention the key setup
    console.log(ex.message);
    if (!res.headersSent) {
      return res.status(502).send({ msg: 'Photo analysis is unavailable right now.' });
    }
    res.end('\n\nThe answer was cut off. Try again in a moment.');
  }
});

// Copies only the editable fields from a request body, or returns null if any are invalid.
// This keeps clients from setting things like id, userName, or date themselves.
function pickReviewFields(body) {
  const answers = ['yes', 'no', 'unsure'];
  const scores = [1, 2, 3, 4, 5];
  const { rating, fryer, grill, prep, menu, celiac, sensitive, staff, comments } = body ?? {};

  const valid = [fryer, grill, prep, menu, staff].every((answer) => answers.includes(answer)) && scores.includes(rating) && scores.includes(celiac) && scores.includes(sensitive) && typeof comments === 'string' && comments.length <= maxCommentLength;
  return valid ? { rating, fryer, grill, prep, menu, celiac, sensitive, staff, comments } : null;
}

// Works out what kind of image a file is from its first bytes, or returns null if it isn't one we accept
function imageType(bytes) {
  const startsWith = (...signature) => signature.every((byte, i) => bytes[i] === byte);
  if (startsWith(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  // WebP is "RIFF", a 4 byte size, then "WEBP"
  if (startsWith(0x52, 0x49, 0x46, 0x46) && bytes.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}

// YYYY-MM-DD in the server's time zone
function today() {
  return new Date().toLocaleDateString('en-CA');
}

async function createUser(email, password) {
  const key = normalize(email);
  const user = {
    email: key,
    // The display name is the part of the email before the @, so celiac_sarah@example.com shows as celiac_sarah
    userName: key.split('@')[0],
    // Only the bcrypt hash is stored, never the password itself
    password: await bcrypt.hash(password, 10),
    token: uuid.v4(),
  };
  await users.insertOne(user);
  return user;
}

// field is 'email' or 'token'. Both are only ever passed in by this file, never taken from a request.
// The value is forced to a string so a JSON body like { "email": { "$ne": "" } } can't turn into a query operator.
async function findUser(field, value) {
  if (!value || typeof value !== 'string') return null;
  const match = field === 'email' ? normalize(value) : value;
  return users.findOne({ [field]: match });
}

function normalize(email) {
  return email.trim().toLowerCase();
}

// httpOnly keeps the token away from frontend JavaScript, and sameSite keeps other sites from sending it.
// The path limits the cookie to the service endpoints. Secure is on unless NODE_ENV=development,
// since some browsers refuse Secure cookies over plain http://localhost.
const authCookieOptions = {
  path: '/api',
  secure: process.env.NODE_ENV !== 'development',
  httpOnly: true,
  sameSite: 'strict',
};

function setAuthCookie(res, token) {
  res.cookie(authCookieName, token, authCookieOptions);
}

// Anything that isn't a file or an endpoint gets the frontend, so React Router can handle the path
app.use((_req, res) => {
  res.sendFile('index.html', { root: 'public' });
});

// Connect first, and exit instead of listening if the database is unreachable
connect()
  .then(() => {
    const httpService = app.listen(port, () => {
      console.log(`GlutenGuard service listening on port ${port}`);
    });
    // WebSocket connections arrive on the same port as the HTTP requests
    peerProxy(httpService);
  })
  .catch((ex) => {
    console.log(ex.message);
    process.exit(1);
  });
