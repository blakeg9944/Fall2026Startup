# CS 260 Notes

This file represents what I have learned about web programming.

- [My startup](https://startup.glutenguard.click)
- [My simon](https://simon.glutenguard.click)

## Helpful links

- [Course instruction](https://github.com/webprogramming260)
- [Canvas](https://byu.instructure.com)
- [MDN](https://developer.mozilla.org)

## AWS

Interesting things I have learned about AWS

- Created an EC2 instance in us-east-1 (N. Virginia) using the class AMI (ami-094c4a0be0b642a24), instance type t3.micro.
- Server public IP (Elastic IP, won't change): `100.52.68.14`
- Public DNS: `ec2-100-52-68-14.compute-1.amazonaws.com`
- SSH into the server with: `ssh -i [path to key pair file] ubuntu@100.52.68.14`
  - If you get a permissions warning on the key file, fix it with `chmod 600 [key pair file]`
- Assigned an Elastic IP so the public IP stays the same even after stopping/restarting the instance. Remember to release it later if it's no longer needed, since it costs money while unattached to a running instance.
- Security group (`launch-wizard-1`) needs inbound rules for SSH (22), HTTP (80), and HTTPS (443), all open to 0.0.0.0/0 — by default only SSH may get added if you click through the wizard too fast, and the page won't load until HTTP/HTTPS are added too.
- Test the server by visiting `http://100.52.68.14` in the browser — use plain http, not https, until Caddy/TLS is configured.

## HTML

Interesting things I have learned about HTML

- Every page starts with `<!DOCTYPE html>` and `<html lang="en">`, and the `<head>` needs `<meta charset="utf-8">`, the viewport meta tag (`width=device-width, initial-scale=1`) so it works on phones, and a `<title>` for the browser tab.
- Structure each page with semantic elements instead of a pile of `<div>`s: `header` (title and `nav`), `main` (the page content broken into `section`s), and `footer` (my name and the GitHub link). This matters for screen readers and makes CSS easier later.
- Headings go in order (`h1` for the app name, `h2` for the page, `h3` for each section) — don't skip levels just to get a smaller font; that's CSS's job.
- Links between my own pages are relative (`href="browse.html"`), so they work both locally and on the server. External links like GitHub use the full URL.
- Forms:
  - Every input should have a `<label for="id">` matching the input's `id`, so clicking the label focuses the input.
  - Useful input types: `search`, `email`, `password`, `checkbox`, `radio`, and `file` (with `accept="image/*"` to only allow images). The browser gives some validation for free with `type="email"` and `required`.
  - Radio buttons are grouped by giving them the same `name` — only one in the group can be picked.
  - `select`/`option` for dropdowns, `textarea` for long text, and `fieldset` + `legend` to group related questions.
  - The `action` attribute says where the form goes on submit. For now I point it at another page since there's no backend yet.
- Tables: `table` > `thead`/`tbody` > `tr` > `th`/`td`. Only use tables for actual tabular data (like a list of reviews), not for page layout.
- Images need an `alt` attribute describing the image. I put my images in an `images/` folder and set `width` so big photos don't blow up the page before CSS exists.
- HTML entities for special characters: `&mdash;` for —, `&amp;` for &.
- Placeholders for future tech: I used HTML comments (`<!-- ... -->`) plus a short italic note on the page to show where the Google Places/Maps API, the database, login, and WebSocket data will go once those parts are built.
- The `<span id="username">` in each header is there so JavaScript can swap in the logged-in user's name later.
- Deploying: `./deployFiles.sh -k <pem key file> -h glutenguard.click -s startup` copies the files to the server (use `-s simon` for Simon). Check the live site afterward — if it still shows the default "Web Programming 260" page, the deploy didn't happen.

## CSS

Interesting things I have learned about CSS

- Load Bootstrap from the CDN first and my own `main.css` after it. When two rules are equally specific, the one that loads later wins, so my styles override Bootstrap's.
- Put colors in CSS variables on `:root` (`--gg-green: #2f7d4f;`) and use them with `var(--gg-green)`. Changing the palette then means editing one line.
- Build tints and shades from the base variables with `color-mix(in srgb, var(--gg-green) 20%, transparent)` instead of hardcoding `rgba(47, 125, 79, 0.2)`. Otherwise changing the base color leaves stale borders and focus rings behind.
- `clamp(min, preferred, max)` scales a font size smoothly with the screen instead of jumping at media query breakpoints. Put a `rem` in the preferred value (`1.1rem + 2vw`) so browser zoom still works.
- Don't put meaningful icons in CSS `content`, because screen readers may read or skip them unpredictably. Use an inline SVG or a span with `aria-hidden="true"` when the text next to it already says the same thing.
- Bootstrap 5 components are built on their own CSS variables. To recolor a button I set `--bs-btn-bg`, `--bs-btn-hover-bg`, and so on inside `.btn-success` instead of fighting its rules. Remember the active and border variables too, or the button flashes blue or gray when clicked.
- The collapsing navbar needs the Bootstrap JS bundle (`bootstrap.bundle.min.js`) at the bottom of the page, or the hamburger button does nothing.
- Google Fonts: add the `<link>` tags to the `<head>`, then use the font in `font-family` with a fallback, e.g. `'Inter', system-ui, sans-serif`.
- Grid vs. flex:
  - **Grid** is for two-dimensional page layout (rows *and* columns). `grid-template-areas` is really readable: name each area (`'map feed' 'list list'`) and then change just that property inside a `@media` query to rearrange everything on mobile.
  - **Flex** is for one row or column of things: the navbar, footer, buttons, a list of chips. `flex-wrap: wrap` plus `gap` handles most responsive wrapping without media queries.
- Write styles mobile first: the default is one column, and `@media (min-width: 768px)` adds more columns on bigger screens.
- **Grid blowout bug:** a wide table inside a `1fr` grid column stretched the whole page on phones, even inside `.table-responsive`. Grid items default to `min-width: auto`, so they refuse to shrink below their content. Setting `min-width: 0` on the grid children fixed it.
- `img { max-width: 100%; height: auto; }` keeps images from overflowing. `object-fit: cover` crops photos to the same size without stretching them.
- Remove fixed `width` attributes from HTML images once CSS handles sizing. A `width="600"` image is wider than a phone.
- Pseudo selectors I used:
  - **Pseudo-classes:** `:hover`, `:focus-visible` (outlines only for keyboard users), `:checked + label` (style the label next to a selected radio), `:nth-child(even)` (zebra stripes), `:nth-of-type()`, `:not(:first-child)`.
  - **Pseudo-elements:** `::before` with `content` (icons and dots), `::placeholder`, `::file-selector-button`, `::selection`.
- To make radio buttons look like chips, hide the input visually (`opacity: 0; position: absolute`) instead of `display: none`, so keyboard and screen reader users can still select them.
- `@keyframes` plus `animation` makes the pulsing live dot. Wrap it in `@media (prefers-reduced-motion: reduce)` to turn the animation off for people who ask for less motion.
- Test responsiveness with the device toolbar in Chrome DevTools at phone (~360px), tablet (768px), and desktop widths, and check that the page never scrolls sideways.

## React

Interesting things I have learned about React

- Setup: `npm init -y`, then `npm install vite@latest -D` (dev only, it builds and serves) and `npm install react react-dom react-router-dom bootstrap`. Scripts: `dev` runs the hot-reloading server at `localhost:5173`, `build` bundles everything into `dist/`, and `preview` serves that bundle so I can test the real build before deploying.
- How Vite expects the project to look:
  - `index.html` at the root is just a shell: the head (title, Google Fonts) and one `<div id="root">` plus `<script type="module" src="/index.jsx">`.
  - `index.jsx` finds that div and mounts the app: `ReactDOM.createRoot(document.getElementById('root')).render(<App />)`.
  - `src/` holds the components and CSS. Vite bundles all of it.
  - `public/` holds static files like images. They get copied as-is, so `public/images/x.jpg` is served at `/images/x.jpg`.
- Bootstrap comes from npm now instead of the CDN: `import 'bootstrap/dist/css/bootstrap.min.css'` before `import './app.css'` (order still matters so my styles win), and `import 'bootstrap/dist/js/bootstrap.bundle.min.js'` so the hamburger menu still works.
- `export default function App` is imported without braces (`import App from './src/app'`). Named exports like `export function Home` need braces (`import { Home } from './home/home'`).
- Routing:
  - `<BrowserRouter>` wraps the whole app. The header and footer sit outside `<Routes>`, so they stay on screen and only the middle swaps when the URL changes. No page reload.
  - `<Route path="/browse" element={<Browse />} />` maps a URL to a component. `path="*"` goes last and catches anything else for a 404 page.
  - `<NavLink>` adds the `active` class and `aria-current` by itself based on the URL, so I deleted the hardcoded `active` from the Home link. Use `<Link>` when I don't want highlighting (the logo, links inside a page).
  - `NavLink` and `Link` crash if they're outside `<BrowserRouter>`.
  - Links to outside sites (GitHub) stay plain `<a href>`.
- Converting HTML to JSX:
  - `class` becomes `className` and `for` becomes `htmlFor`, because both are reserved words in JavaScript.
  - Comments are `{/* ... */}`. HTML comments don't work in JSX.
  - Every tag has to close, so an empty `<textarea></textarea>` becomes `<textarea />`.
  - Numbers can go in braces (`rows={6}`) instead of quotes.
  - `data-bs-*` and `aria-*` attributes stay hyphenated, and entities like `&mdash;` still work.
  - A component returns one outer element. Wrap multi-line JSX in `return ( ... );`.
  - JSX drops the whitespace at a line break. Two `<span>`s on separate lines end up touching. Keep them on one line or add `{' '}`.
  - Later (P2), form values will need `defaultValue` / `defaultChecked` instead of `selected` / `checked`.
- Image paths need a leading slash (`/placeholder.png`). Without it the path is relative to the current URL and breaks on nested routes.
- My sticky-footer layout was on `body { display: flex }`, but React puts everything inside `<div id="root">`, so `main` and `footer` weren't body's children anymore. Moved the rule onto a `.app` wrapper div inside `App` (Simon does the same with `.body`).
- CSS per component: each page has its own CSS file next to its JSX (`home/home.css`) and imports it. Vite still bundles all CSS into one file, so the rules aren't actually scoped to that page. It's just organization. Rules more than one page uses (`.page-intro`, `.table`, `.live-feed`, rating badges) stay in `app.css`.
- `npm run build` prints `"use client"` warnings from React Router. Those are for server rendering frameworks and are safe to ignore.
- The production server already sends `index.html` for unknown paths, so refreshing on `/browse` still loads the app instead of a 404.
- Deploying: `./deployReact.sh -k keys/default.pem -h glutenguard.click -s startup` replaces the old `deployFiles.sh`. It runs `npm install` and `npm run build`, then copies only the `dist/` bundle to the server, so source files, notes, and keys never get uploaded.

### Simon React P2: Reactivity

- `useState` holds values that change over time. Calling the setter (`setQuote(...)`) re-renders the component. Changing a normal variable does nothing visible.
- `useEffect(fn, [])` runs once, after the first render. That's where loading data goes (About will `fetch` the image and quote later; Scores reads `localStorage`). A dependency list like `[sequence]` re-runs the effect whenever that value changes. With no list at all it runs after every render.
- State updates aren't immediate. In `SimonGame`, `setSequence(newSequence)` doesn't change `sequence` until the next render, so the code that plays the sequence lives in a `useEffect` that depends on `[sequence]`.
- Lifting state up: `App` owns `userName` and `authState` because the nav menu needs them too. `Login` and its children can't change them directly. They call `onAuthChange(...)`, a function `App` passed down as a prop. On refresh, `App` starts with `localStorage.getItem('userName')`, so the login sticks.
- Conditional rendering is just `{authState === AuthState.Authenticated && <Authenticated />}`. The nav links for Play and Scores show up the same way.
- Refs let a parent call into a child. `SimonButton` uses `forwardRef` and `useImperativeHandle` to expose a `press()` method, and `SimonGame` calls it to play the sequence back on its own.
- Lists are built by looping and returning JSX (`<tr key={i}>`). Every item in a list needs a unique `key`.
- Controlled inputs: `<input value={userName} onChange={(e) => setUserName(e.target.value)} />`. React state is the source of truth, and the Login button uses `disabled={!userName || !password}`.
- An effect that subscribes to something must return a cleanup function, or the subscription stays after the component is gone. `Players` adds a handler to `GameNotifier` and removes it on unmount.
- Bugs I found and fixed in the example code:
  - `removeHandler` called `this.handlers.filter(...)` and threw the result away, because `filter` returns a new array. So handlers piled up each time I left and came back to Play, and every message showed twice, then three times.
  - `slice(1, 10)` on a list with the newest item first dropped the newest message. It should be `slice(0, 10)`.
- With `[]` as the dependency list, an effect keeps the state values from the first render. So `Players` updates with `setEvent((prev) => [event, ...prev])`. Reading `events` directly there would always see an empty list.
- The mocks (`setInterval` fake scores in `GameNotifier`, `localStorage` for scores and login) are shaped like the real calls, so swapping in `fetch` and WebSocket later only changes the inside of the functions.
- Live at https://simon.glutenguard.click, deployed with `./deployReact.sh -k keys/default.pem -h glutenguard.click -s simon`.

### GlutenGuard React P2

- One data layer in `src/data/` so the components never touch seed data or `localStorage` directly: `mockData.js` (seed restaurants and reviews), `reviewStore.js` (`getReviews`, `addReview`, `updateReview`, `deleteReview`), `places.js` (mock Google Places `searchPlaces` and `getPlaceDetails`), and `stats.js` (`summarize`, `badgeClass`). Each function is shaped like the real service call, so later only the inside changes.
- `localStorage` only stores strings, so the review list goes in with `JSON.stringify` and comes out with `JSON.parse`. The first `getReviews()` call finds nothing, saves the seed reviews, and returns them. If the stored JSON is corrupted, the `try/catch` falls back to reseeding instead of crashing the app.
- New review ids come from `crypto.randomUUID()`. The date uses `toLocaleDateString('en-CA')` because that formats as `YYYY-MM-DD` in the user's own time zone. `toISOString()` is UTC and can be a day ahead in the evening.
- A review's rating is the average of the celiac and sensitive confidence answers, so the form doesn't need a separate star field.
- `summarize()` ignores "unsure" answers for kitchen practices, since they say nothing about the kitchen. It labels a practice "Yes" at 75% or more agreement, "Usually" at 50% or more, and "No" below that.
- `App` owns `userName` with `useState(localStorage.getItem('userName') || '')`. The initial value is read once on the first render, so a refresh keeps the login. The header shows `userName || 'guest'`, and Logout clears both `localStorage` and the state. Pages will get `userName` and the login/logout handlers as props.
- Controlled form: one `useState` object holds every field, and each input has `value={form[field]}` and an `onChange` that calls `update(field, value)`. `update` uses `setForm((previous) => ({ ...previous, [field]: value }))`. React only re-renders when it gets a new object, so I copy the old one and replace one field. Mutating `form` directly would do nothing visible. The submit button is `disabled={!form.celiac || !form.sensitive}` so a review can't be sent without both confidence answers.
- Route params: `useParams()` reads `:id` from `/restaurant/:id` and `/review/:id`, and `useSearchParams()` reads `?edit=<reviewId>`. `useNavigate()` sends the user somewhere after an action, like back to the restaurant after submitting. Before this the routes had no ids, so every restaurant page showed the same restaurant.
- `useEffect` dependency lists decide when it re-runs. `Restaurant` loads with `[id]` so it reloads when the URL changes to another restaurant while the component stays mounted. `MyReviews` uses `[userName]`. The edit prefill in `Review` uses `[editId]`.
- Every mock live feed is a `setInterval` inside a `useEffect` that returns `() => clearInterval(timer)`. Without the cleanup, each visit to the page starts another timer on top of the old ones and the feed speeds up. This is the same bug I found in Simon's `removeHandler`.
- Feed updates use the functional form, `setEvents((previous) => [event, ...previous].slice(0, 5))`. The interval callback was created on the first render, so reading `events` directly would always see the empty starting list.
- Derived values don't need state. The rating, practice answers, and confidence tiles are computed from `reviews` on every render with `summarize(reviews)`. Search results are `searchPlaces(query)` called in the render body. Storing them in state too would mean keeping two copies in sync. `useEffect` is for talking to things outside React (loading data, timers), and the search is a synchronous mock, so it doesn't need one. The real Google Places call will be async and will.
- Conditional rendering handles every state a page can be in: logged out vs. logged in, empty list, unknown id, and "not your review" on the edit URL. I return early from the component for those, so the main JSX only deals with the normal case.
- Everything that will need the service is behind a function in `src/data/` (`getReviews`, `searchPlaces`, `login`). Only the inside of those functions has to change to call `fetch` and the WebSocket later. The components shouldn't need to change except to wait for the async results.

### GlutenGuard Service

- The repo now holds two apps. The frontend is in the root with its own `package.json`, and the backend is in `service/` with its own. Backend packages (`express`, `cookie-parser`, `bcryptjs`, `uuid`) get installed from inside `service/`. Putting them in the root `package.json` is what causes 502 errors after deploying.
- In development the frontend runs on Vite (port 5173) and the service on port 4000. `vite.config.js` proxies anything starting with `/api` to port 4000, so the frontend can always `fetch('/api/...')` with a relative path. In production Express serves the built frontend with `express.static('public')` and the API from one port, so the same relative paths work without CORS.
- Security hardening from a code review: failed logins all say "Invalid email or password." so the response can't be used to find out which emails have accounts. Review comments are capped at 2000 characters on the server (and with `maxLength` on the textarea). The auth cookie has `path: '/api'`, so the browser only sends it to the service, and `clearCookie` has to pass the same path or logout won't remove it. The cookie is `secure` unless `NODE_ENV=development`, so run the service locally with `NODE_ENV=development node index.js` if the browser rejects the cookie over plain http (Safari does). Production needs no change because `secure` is the default and `pm2 restart` keeps its old environment.
- Endpoints hang off an `express.Router()` mounted at `/api`. The last handler sends `index.html` for any other path so refreshing on `/browse` still loads the React app.
- Auth: `POST /api/auth/create` and `/login`, `DELETE /api/auth/logout`, and `GET /api/auth/me`. Passwords are hashed with `bcrypt.hash(password, 10)` and checked with `bcrypt.compare`. Only the hash is stored. Login gives the user a random `uuid` token that is stored on the user and sent as a cookie.
- The cookie is `httpOnly` (frontend JavaScript can't read it), `secure`, and `sameSite: 'strict'` (other sites can't send it). The browser attaches it to every request on its own, so the frontend never touches the token.
- `verifyAuth` is middleware: `apiRouter.post('/reviews', verifyAuth, handler)`. It finds the user that owns the cookie's token, answers 401 if there isn't one, and otherwise sets `req.user` and calls `next()`.
- The server decides who the author is. `POST /api/reviews` uses `req.user.userName` and ignores any `userName` in the body. `PUT` and `DELETE` answer 403 if the review belongs to someone else. Hiding the Edit button on the frontend isn't security, the check has to be on the server.
- `pickReviewFields` copies only the fields a client may set and validates them, so a request can't set `id`, `date`, or `userName`.
- The service keeps users, reviews, and tokens in memory, so everything resets when it restarts. The seed restaurants and reviews live in `service/seedData.js`. The next deliverable moves this into a database.
- `fetch` returns a Promise, so every function in `src/data/` is now `async`. Pages can't compute results during render any more. They keep results in state and fill it from a `useEffect`: `getReviews().then(setReviews)`.
- A slow response can arrive after the user has moved on (typing in the search box, or going to another restaurant). The effect uses `let ignore = false` and its cleanup sets `ignore = true`, and the `.then` only calls the setter if `!ignore`. Without it, an old answer can overwrite newer data.
- A page that is still loading needs its own state. `place` starts as `undefined` (loading), becomes `null` if the id doesn't exist, or the place object. Treating loading and not-found the same shows "Restaurant not found" for a moment on every visit.
- The login survives a refresh because `App` calls `GET /api/auth/me` on load, and the cookie says who the user is. I removed `localStorage` for the user name, since the cookie is the only thing the server trusts. The routes wait for that answer (`authChecked`) so a logged-in user doesn't see "Log in" flash on My Reviews.
- Third party service (replaced later, see Google Places and Maps below): Nominatim (OpenStreetMap's geocoder) turns a restaurant's address into coordinates. `fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=...')` needs no key and allows CORS, so the browser can call it directly. Google Places isn't an option here because it needs a secret key, so I'm saving it for the next deliverable. The coordinates come back as strings, so I convert them with `Number(...)`.
- Nominatim's usage policy allows about one request per second and no search-as-you-type. I look up each address once and keep the answer in a `Map`, so revisiting a restaurant makes no new request.
- Leaflet draws into a DOM element by itself, so the component only gives it a `<div ref={...}>` and creates the map inside `useEffect`. The effect returns `() => map.remove()`. Without that, going back to the page tries to start a second map on the same element and throws an error. Leaflet's tile images load through `<img>` tags, so only the Nominatim lookup is a `fetch`.
- Leaflet finds its marker icon images by guessing file paths, and that breaks after Vite bundles the app. The fix is to import the PNGs from `leaflet/dist/images/` and pass the URLs to `L.icon`.
- `deployService.sh` (copied from Simon Service) builds the frontend into `build/public`, copies `service/*.js` and `service/*.json` beside it, uploads that, runs `npm install` on the server, and runs `pm2 restart startup`. `pm2 restart` needs a process named `startup` to already exist on the server, and Caddy has to proxy the subdomain to port 4000.

## Simon DB

- Live at https://simon.glutenguard.click, deployed with `./deployService.sh -k keys/default.pem -h glutenguard.click -s simon`.
- Simon is now three layers: React frontend, Express service (behind Caddy, run by pm2), and MongoDB Atlas for the database. Users, password hashes, tokens, and scores are stored in the database, so they survive a service restart.
- The credentials live in `service/dbConfig.json` (`hostname`, `userName`, `password`). It is in `.gitignore` so it never reaches GitHub. `deployService.sh` copies `service/*.json`, so the file is uploaded to the server with the service.
- `database.js` connects with `mongodb+srv://user:password@host` and pings the database on startup. If the ping fails the service exits, so a bad credential shows up right away in `pm2 logs` instead of as odd errors later.
- MongoDB stores JavaScript-like objects, so most functions are a pass-through: `findOne({ email })`, `insertOne(user)`, `updateOne({ email }, { $set: user })`. Only `getHighScores` has real logic: `find({ score: { $gt: 0, $lt: 900 } }, { sort: { score: -1 }, limit: 10 })`.
- Collections are created the first time something is inserted. There is no schema, so MongoDB won't reject a document with a field I didn't expect. Anything a client sends must be validated by the server before it goes into a query or an update.
- Atlas only accepts connections from allowed IP addresses, so the server's Elastic IP has to be on the Network Access list.
- A unique index is the real guard against duplicate emails, because the "does this user exist" check and the insert are two separate steps and two signups can slip between them. The second insert then fails with error code `11000` (duplicate key). GlutenGuard catches that code and answers 409, the same as the friendly check, and rethrows anything else.
- `database.js` exports a `connect()` function instead of pinging in a function that runs on import. `index.js` awaits it before `app.listen()`, so the server never starts accepting requests without a database. The unique index is created inside `connect()` and awaited too, so a failure there isn't silently lost.

## Google Places and Maps

- There are two kinds of Google keys. The Places API is called from the server, so its key is a secret and lives in a gitignored file (`service/googleConfig.json`). The Maps JavaScript API runs in the browser, so its key can't be hidden. It is made safe by restricting it in Google Cloud to my site's addresses (HTTP referrers) and to the one API.
- A referrer pattern needs the wildcard. `https://example.com/` only matches that exact URL, and `https://example.com/*` matches every page. A subdomain like `startup.example.com` is a different referrer and needs its own entry.
- Vite only exposes environment variables that start with `VITE_`, and only reads `.env` at startup. The value is copied into the built JavaScript at `npm run build`, so the machine that builds needs the `.env` file.
- A field mask (`X-Goog-FieldMask`) says which fields Google should send back, and Google bills by which fields are requested. The search asks only for id, name, address, and location. Opening hours are a more expensive field, so only the details call asks for them.
- Google's terms only allow storing a place ID for good. Names, addresses and hours may only be kept briefly, so reviews store the place ID and the service caches the rest in memory for an hour. A cache miss just calls Google again, so nothing breaks when the service restarts.
- Google lists opening hours starting on Monday and gives the place's UTC offset, so "today" is worked out from the restaurant's time zone and not the server's.
- With `loading=async`, the Maps script's `onload` fires before `google.maps.importLibrary` exists. The first page visit threw an error and the second one worked, because the script had finished by then. Passing `callback=` makes Google say when it is ready.
- Advanced markers only fire `gmp-click` if they are created with `gmpClickable: true`. Without it the pins drew correctly and did nothing when clicked, so checking that the pins appear isn't enough, the click needs testing too.
- A list handed to a map component has to keep the same identity between renders (`useMemo`). The fake WebSocket tick re-rendered Browse every 5 seconds, and a new array each time would have redrawn every pin and closed any open popup.
- `deployService.sh` already copies `service/*.json` to the server, so `googleConfig.json` goes up the same way `dbConfig.json` does.

## Startup DB

- The startup service now uses the same three layers as Simon DB. `service/database.js` connects to MongoDB Atlas with `service/dbConfig.json` (gitignored, and copied to the server by `deployService.sh`), and exports the `users` and `reviews` collections. It uses its own database, `glutenguard`, in the same Atlas cluster as Simon, so the two apps never share data.
- Moving from arrays to a database made every helper `async`. `findUser` was already `async` and awaited, so `verifyAuth` didn't need to change, but each review endpoint had to become `async` and `await` its query. Express 5 catches a rejected promise from an async handler and answers 500, so a database error doesn't crash the service.
- MongoDB has no schema, and it reads an object in a query as an operator. A login body of `{"email": {"$ne": ""}}` would match the first user in the collection. `findUser` only accepts strings, and the review filters only accept strings from `req.query`.
- `insertOne` adds an `_id` to the object it is given. The POST handler inserts a copy so the response doesn't have an `_id`, and reads use `{ projection: { _id: 0 } }`.
- Uniqueness belongs in the database. The `findUser` check before creating an account can lose a race with a second signup, so `users.createIndex({ email: 1 }, { unique: true })` is what actually enforces it.
- `$set` changes only the fields I name, and `$unset` removes one. Logging in sets a new token, so an old token stops working, and logging out unsets it. `updateOne({ id }, { $set: fields })` only gets the fields that passed `pickReviewFields`, so a client still can't change a review's author or date.
- To test it I started the service with `NODE_ENV=development` so the cookie works over `http://localhost`, then used `curl -c` and `-b` to keep the cookie between calls. `curl` treats `[` and `]` in a URL as a pattern, so a URL with brackets needs `-g`.
- Testing on the live site found a bug in the review form. The staff question ("Did the staff understand celiac safety?") was an on/off switch saved as `true` or `false`, and a switch nobody touched was saved as `false`. The restaurant page then showed "Staff trained on celiac safety: No" for a reviewer who never answered. A boolean can't say "I don't know", which is why the kitchen questions already used `yes`, `no`, or `unsure`.
- The fix was to make the staff question a Yes / No / Unsure dropdown that starts on Unsure, and to make `pickReviewFields` accept only those three strings. Without that server check, a client could still save a boolean, because the database has no schema to refuse it.
- Reviews that were already saved still have `false` in the database. I can't tell a real "no" from an untouched switch, so `staffAnswer` in `src/data/stats.js` counts `false` as `unsure` and `true` as `yes` when the page is built. Changing the stored data would have been a risky guess, and handling the old values on read costs nothing. When a data format changes, old documents in the database still have the old shape.

## Startup WebSocket

- A WebSocket starts as a normal HTTP request that asks to upgrade. `ws` attaches to the server that `app.listen()` returns, so HTTP and WebSocket share one port, and `path: '/ws'` means only upgrades for that path become sockets. Any other path gets a 400. The deployed service needs no second port.
- A connection can die without saying goodbye, like a phone losing signal, and the server never finds out. The fix is a ping every 10 seconds. A socket that didn't answer the last ping (`isAlive` still false) gets `terminate()`d. Without it the viewer count would only ever go up.
- Every socket needs an `error` listener. `maxPayload` makes `ws` close a socket that sends something too big, and it emits an `error` to do it. With no listener, one bad message crashes the whole service. I tested it by sending 5,000 bytes and checking that the next connection still worked.
- Vite only proxies WebSockets if the entry says `ws: true`. `'/ws': { target: 'ws://localhost:4000', ws: true }` forwards the upgrade, and plain `'/api': 'http://localhost:4000'` is HTTP only. Vite's own hot reload socket uses a different path, so they don't collide.
- The browser picks `ws` or `wss` from `window.location.protocol`, and uses `window.location.host`, so the same code works on `localhost:5173` in development and on the https site in production.
- One shared socket in `src/data/liveSocket.js`, not one per page. `subscribe()` returns a function that unsubscribes, which is exactly what a `useEffect` cleanup wants. The socket reconnects every 3 seconds after it closes.
- A server restart wipes everything the server remembered about a connection, like which restaurant it was viewing. So `subscribe` takes an `onOpen` that runs on every connect, including reconnects, and pages use it to say "I'm on this restaurant" again and to reload their data. Messages only reach sockets that are open when they are sent, so a browser that was offline missed them.
- The server decides what is true. The browser never sends a review over the socket. It still POSTs to `/api/reviews`, and the server broadcasts after the database write succeeds and the login and ownership checks pass. The viewer count is also counted on the server, from the sockets that say they are on that restaurant. Browsers can't count each other.
- `broadcast()` skips sockets whose `readyState` isn't `OPEN`, so a half-closed socket can't throw in the middle of an API request.
- Messages are small JSON objects with a `type`: `review` (with an `action` of created, updated or deleted), `viewers`, `writing`, and `view` going the other way. The server parses with a try/catch and ignores anything it doesn't recognize, because a client can send whatever it wants.
- The login cookie has `path: '/api'`, so the browser doesn't send it to `/ws`. That means the socket doesn't know who is logged in, so "someone started writing a review" is anonymous. A script could fake that message, so each socket can only send one every 15 seconds and the place ID has to be a string under 200 characters.
- `applyReviewEvent` turns an event into the next list of reviews. A review that is already in the list is replaced instead of added, so the same event arriving twice, or racing with the page's own fetch, can't show a review twice. It returns a new array and never changes the one it was given, which React needs to notice the change.
- React updates from a socket need the functional form, `setReviews((previous) => ...)`. The `onMessage` callback is created once and keeps seeing the state from the render it was made in. Anything it compares against, like the restaurant `id`, has to be in the effect's dependency list, so the effect runs again and a new callback replaces it.
- The effect cleanup does two jobs: unsubscribe, and send `{ type: 'view', restaurantId: null }`. Skipping the second would leave everyone else's viewer count too high until the tab closed.
- A feed's "2 minutes ago" only changes if something re-renders. `<TimeAgo>` redraws itself every 5 seconds with `useReducer` as a cheap counter. The old fake feeds got this for free from their own timers.
- My Reviews uses the same events another way. Someone else's new review at a restaurant I've reviewed is a notification. My own reviews just update the list, so a review written in another tab shows up. The effect's key is the list of restaurant IDs, so it listens for a new place after I review it.
- The rubric says no mocks, so I deleted every fake feed. The review form's photo picker saved nothing, so I built photo upload instead of hiding the field.
- Photos: `multer` with `memoryStorage()` reads the upload. `limits` caps the size at 2 MB and `files: 1, fields: 0` refuses anything else. The photo goes into a `photos` collection as bytes, since the deploy script wipes the service folder and files saved there would vanish.
- The type check reads the file's first bytes (`FF D8 FF` for JPEG, the PNG signature, `RIFF....WEBP`). The filename and the `Content-Type` the browser sends are only claims. A text file named `evil.png` gets a 415. The photo is served with `X-Content-Type-Options: nosniff` and a `Content-Security-Policy: sandbox` header, so it can only ever be treated as an image.
- Each upload gets a new random ID, so the photo URL can be cached for a year (`immutable`). Replacing a photo changes the URL, so nobody sees a stale one.
- multer reports through a callback. Doing database work inside that callback means an error escapes Express's handling and crashes the service. Wrapping `uploadPhoto(req, res, cb)` in a promise lets the route stay a normal `async` function, and Express 5 catches rejections from those.
- `FormData` sets its own `Content-Type` with a boundary. Setting `'Content-Type': 'multipart/form-data'` by hand leaves out the boundary and the server can't split the fields. Only the JSON requests set the header.
- A review and its photo are two requests, because the photo needs the review's id. If the upload fails after the review saved, staying on the form would let a retry save a second copy. So the form moves to that review's edit page with the error. A `saving` flag also disables the button while a request is running, which stops a double click from doing the same thing.
- I tested the pages without clicking through them by rendering them in jsdom against the real service and a real WebSocket, with only Google's place lookup faked. Those tests wrote accounts and reviews to the real Atlas database, so each one ended by deleting what it made.
