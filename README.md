#GlutenGuard

[My Notes](notes.md)

Gluten Guard is a mobile/web app designed for users to share their experiences about how manageable different restaurants are about allergies and sensitivity to glutenous items. Users will be able to login/register and then search for the desired restaurant and fill out a review. The website will be integrated with google places/maps API to tie user review data to address/location so other users can view reviews. 

> [!NOTE]
> This is a template for your startup application. You must modify this `README.md` file for each phase of your development. You only need to fill in the section for each deliverable when that deliverable is submitted in Canvas. Without completing the section for a deliverable, the TA will not know what to look for when grading your submission. Feel free to add additional information to each deliverable description, but make sure you at least have the list of rubric items and a description of what you did for each item.

> [!NOTE]
> If you are not familiar with Markdown then you should review the [documentation](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) before continuing.

### Elevator pitch

Ever been out to eat with someone with a bad allergy? Growing up my mother and only sibling suffered from severe gluten allergies. I can still remember how painful it was to eat a restaurant where gluten was accidentally snuck into the food. A nice evening out suddenly turned into a day of painful sickness. GlutenGuard is a mobile/web service that helps people with celiac disease or gluten sensitivity find restaurants they can actually trust. Not just dining locations with a gluten-free item on the menu, but ones with practices that prevent cross-contamination. Users search for a restaurant and see or submit reviews answering questions a typical review site never asks. For example, does the kitchen use a separate fryer or grill? Is there a dedicated gluten-free prep area? How confident would someone with celiac disease feel eating here versus someone who's just gluten-sensitive? After answering these questions: other people who struggle with the same troubles of finding reliable gluten free vendors will be able to view and share their own reviews. All this goes to helping and protecting the ones we love most while still maintaining the magic of a going out to eat a meal.

### Design

![Design image](design_pic.png)

Diagram highlights the search bar with google maps/google places API integrated. Users use the already large library to ping their reviews to the address associated with the restaurant. Easy to use homepage with header that includes a way to login/logout. Only two other links that let users browse different reviews from a map or view their previous reviews from other dining locations.


### Key features

- **Gluten-free safety search**: Search any restaurant via the Google Places API and see a GF safety profile. This includes whether they use a separate grill/fryer, have a dedicated GF menu, and an aggregated cross-contamination rating.
- **Structured community reviews**: Logged-in users submit detailed GF reviews (not just star ratings) covering kitchen practices, and can browse, edit, or delete their own review history.
- **Real-time activity feed**: WebSocket-powered live updates show how many people are currently viewing a restaurant and push new reviews to everyone on that page instantly, without a refresh.

### Technologies

I am going to use the required technologies in the following ways.

- **HTML** - Mobile friendly homepage, a restaurant search page, a restaurant detail/review page, a review submission form, and a login/register page that prompts upon opening the site (can be skipped if just wanting to browse). Explicitly mobile friendly.
- **CSS** - User friendly styling that is designed to work with both mobile and desktop views. Consistent styling for review indicators (color-coded cross-contamination ratings).
- **React** - Components for restaurant search-as-you-type, restaurant detail view with aggregated gluten free stats, a review submission form, and a live viewer/review feed that updates via WebSocket without a page reload.
- **Service** - A backend with endpoints for authentication (register/login/logout/session check). Includes app-specific functionality like utilizing Google Places API (LINK TO API: https://developers.google.com/maps/documentation/places/web-service/overview) to search for specific locations, fetching/caching restaurant data, and creating/editing/deleting gluten-free reviews. 
- **DB/Login** - Three main categories: users, review, and restaurants. Login is required to submit a review but any user can browse. Users table includes a secure way to do auths and store username and passwords.
- **WebSocket** - Real-time broadcast of new reviews (and updated average rating) to everyone viewing that restaurant's page.

## 🚀 Specification Deliverable

> [!NOTE]
> Fill in this sections as the submission artifact for this deliverable. You can refer to this [example](https://github.com/webprogramming260/startup-example/blob/main/README.md) for inspiration.

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [X] I completed the prerequisites for this deliverable (Git commit requirement)
- [X] Proper use of Markdown
- [X] A concise and compelling elevator pitch
- [X] Description of key features
- [X] Description of how you will use each technology including your 3rd party API and use of WebSocket
- [X] One or more rough sketches of your application. Images must be embedded in this file using Markdown image references.

## 🚀 AWS deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [X] **Rented EC2 server** - I completed this part of the deliverable.
- [X] **Leased domain name** - I completed this part of the deliverable.
- [X] **Server accessible** from my domain: [https://glutenguard.click/](https://glutenguard.click/) - I completed this part of the deliverable.

## 🚀 HTML deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [X] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits). Simon is deployed to [simon.glutenguard.click](https://simon.glutenguard.click), every page footer links to this GitHub repository, and the work is spread across multiple commits.
- [X] **HTML pages** - Five pages: `index.html` (home, search, and login), `browse.html` (map and reviewed restaurants), `restaurant.html` (a restaurant's gluten-free safety profile and reviews), `review.html` (review form), and `my-reviews.html` (the logged-in user's review history).
- [X] **Proper HTML element usage** - Every page uses `header`, `nav`, `main`, `section`, and `footer`. Forms use `label`, `fieldset`, `legend`, `select`, radio buttons, a checkbox, `textarea`, and a file input. Tabular data is in `table` elements with `thead` and `tbody`.
- [X] **Links** - Every page has nav links to Home, Browse Reviews, and My Reviews. Restaurant names link to the restaurant page, the restaurant page links to the review form, and My Reviews has Edit and Delete links.
- [X] **Text** - Each page explains its purpose. The restaurant page summarizes kitchen practices (separate fryer, separate grill, GF menu, staff training) and shows written reviews.
- [X] **3rd party API placeholder** - The home page search results, the browse page map, and the restaurant name, address, and hours are marked as coming from the Google Places and Google Maps APIs.
- [X] **Images** - The browse page has a placeholder map image, and My Reviews shows two meal photos with the Backdoor Burger review.
- [X] **Login placeholder** - The home page has an email and password form with Login and Create Account buttons. Each page header shows the current username, and My Reviews shows the signed-in user with a Logout link.
- [X] **DB data placeholder** - The reviewed restaurants table, the restaurant reviews and aggregated ratings, and the My Reviews history are all marked as data stored in and loaded from the database.
- [X] **WebSocket placeholder** - The restaurant page's Live activity section (viewer count and new reviews), the browse page's Recent activity feed, and the My Reviews notifications are marked as real-time WebSocket updates.

## 🚀 CSS deliverable

For this deliverable I styled the application with Bootstrap and my own `main.css`, which every page loads after Bootstrap so my rules take priority.

- [X] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits). Simon CSS is deployed to [simon.glutenguard.click](https://simon.glutenguard.click), every page footer links to this GitHub repository, and the styling is spread across multiple commits (base styles, header/footer, home layout, home colors, browse layout, rating badges, restaurant layout, restaurant colors, review form layout, review form colors, My Reviews, and a final polish and overflow fix).
- [X] **Visually appealing colors and layout. No overflowing elements.** - A green and cream palette is defined once as CSS variables in `:root` and used everywhere. The home page has a gradient hero banner and white cards with a thin border and a soft shadow. Cross-contamination ratings are color-coded pill badges: green for safe, amber for caution, and red for risk. Yes/No answers are colored the same way. On the restaurant page, each kitchen practice in the safety profile gets a colored ✓ (yes), ~ (usually), or ✗ (no) mark. The celiac and gluten-sensitive confidence levels are shown as tiles with a tinted background (green when confidence is high). The live viewer count is a green pill. On the review form, each section is its own card. The confidence radio buttons are shown as rounded chips that turn green when selected. The file upload button is styled to match the palette. To prevent overflow, images are capped at `max-width: 100%`, the browse and restaurant tables are wrapped in `.table-responsive` so they scroll inside their card on phones, and list items, the footer, and the confidence tiles wrap with `flex-wrap`. I found that wide tables were still stretching the page on phones because grid items default to `min-width: auto`, so I set `min-width: 0` on every grid child. I checked every page at 360px, 768px, and 1280px wide with no horizontal scrolling.
- [X] **Use of a CSS framework** - Bootstrap 5.3.3 is loaded from a CDN on every page. I used its navbar with a collapsing hamburger menu for small screens, plus its `container`, `list-group`, `table`, `input-group`, `form-control`, `form-select`, `form-check`, and button classes. It also provides the `form-switch` toggle on the review form. I restyled Bootstrap's `.btn-success` and `.btn-outline-success` by overriding its `--bs-btn-*` variables so the buttons match my palette.
- [X] **All visual elements styled using CSS** - Nothing on any page is left with default browser styling:
  - **Header and footer:** a dark green navbar with hover and active link states, the current user shown as a pill (`#username`), and a matching green footer.
  - **Forms:** every input, select, radio, checkbox, textarea, file input, and button uses Bootstrap form classes plus my own colors and green focus glows.
  - **Tables:** themed headers with a green underline, zebra striping, hover rows, rating badges, and colored Yes/No/Unsure answers.
  - **Live feeds:** the recent activity, live activity, and replies feeds have a pulsing green dot on the newest item (a `@keyframes` animation) and gray dots on older items.
  - **My Reviews:** a summary card with a round gradient avatar, and the review history as a list of bordered cards (not a table, since each review is a paragraph with photos). Each card shows the restaurant name and date on the left with the rating badge on the right, then the review text, the photos as rounded, cropped thumbnails in a flex row that zoom slightly on hover, and small outline Edit/Delete buttons. The card border turns green on hover.
  - **Small details:** the placeholder notes about future API, database, and WebSocket data are small, gray, and italic. Text selection is highlighted green. Cards lift slightly on hover.
- [X] **Responsive to window resizing using flexbox and/or grid display** - The `body` is a flex column so the footer stays at the bottom, and the header and footer use flexbox. The navbar collapses into a toggle menu below 768px. Every page with a layout stacks into one column on phones and spreads out on wider screens:
  - **Home:** a CSS grid puts search and login side by side (`3fr 2fr`) at 768px.
  - **Browse:** `grid-template-areas` puts the map and recent activity side by side at 992px, with the restaurant table spanning the full width below.
  - **Restaurant:** `grid-template-areas` puts the safety profile and live activity side by side at 992px, with the reviews table below.
  - **Review form:** the form is a flex column, and the four kitchen questions are a grid that becomes two columns at 768px. The confidence chips and the kitchen practice rows wrap with `flex-wrap`.
  - **My Reviews:** `grid-template-areas` puts the user summary and replies side by side at 992px, with the review history below. The review cards are flex columns, so the text, photos, and buttons stack at every width with no sideways scrolling, and the photo row wraps with `flex-wrap`. The summary card is a flex row that wraps the Logout button underneath on phones.
  - **Small phones:** below 576px, card padding and heading sizes shrink.
- [X] **Use of a imported font** - I import two Google Fonts with a `<link>` in every page's `<head>`. **Atkinson Hyperlegible Next** is the body font, set on `body`. It was designed by the Braille Institute to stay readable for low-vision readers, which fits an app about safety information. **Poppins** is used for headings, the GlutenGuard logo, table headers, form section titles, and the confidence levels.
- [X] **Use of different types of selectors including element, class, ID, and pseudo selectors** - All in `main.css`:
  - **Element:** `body`, `main`, `h1`–`h4`, `a`, `img`, `header`, `footer`.
  - **Class:** `.gg-card`, `.hero`, `.rating-badge`, `.safe`, `.caution`, `.risk`, `.live-feed`, `.practice-list`, `.confidence`, `.placeholder-note`, `.photo-row`.
  - **ID:** `#username`, `#map`, `#search-card`, `#safety-profile`, `#live-activity`, `#user-summary`, and the other section ids that place each card in its grid area.
  - **Pseudo-classes:** `:hover`, `:focus-visible`, `:checked` (with `+` to style the label next to a selected radio), `:nth-child(even)` for table stripes, `:first-child`, `:last-child`, and `:not()`.
  - **Pseudo-elements:** `::before` for the ✓/~/✗ practice marks (on an `aria-hidden` `.practice-icon` span, since the row's Yes/Usually/No text already says it) and the live dot; `::placeholder`, `::file-selector-button`, and `::selection`.
  - **Combined selectors:** descendant (`header .nav-link`), child (`.home-grid > *`), and attribute (`input[type='file']`).

## 🚀 React part 1: Routing deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [X] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits). Simon React P1 is deployed to [simon.glutenguard.click](https://simon.glutenguard.click). The startup React version is deployed to [startup.glutenguard.click](https://startup.glutenguard.click) with `deployReact.sh`. The home page has a "View the GitHub repository" button in the hero, and every page's footer has my name and a GitHub Repository link. A commit for each step: setup, restructure, layout, routes, each page's conversion, each page's CSS, notes, the deploy script, and this README. What I learned is in the React section of [notes.md](notes.md).
- [X] **Bundled using Vite** - I installed Vite, React, React DOM, React Router, and Bootstrap with npm, and added `dev`, `build`, and `preview` scripts to `package.json`. I reorganized the project the way Vite expects:
  - **`index.html`** is now a shell with the Google Fonts links and a single `<div id="root">`.
  - **`index.jsx`** mounts the `App` component into that div.
  - **`src/`** holds all the components and CSS.
  - **`public/`** holds the map placeholder and the meal photos.
  - Bootstrap's CSS and JS are imported from npm instead of the CDN.
  - `deployReact.sh` runs `npm run build` and uploads only the `dist/` bundle to the server.
- [X] **Components** - Each of my five HTML pages is now its own React component in its own folder, with its own CSS file:
  - **`Home`** (`src/home/`): hero banner with the GitHub link, restaurant search with Google Places results, and the login form.
  - **`Browse`** (`src/browse/`): map placeholder, reviewed restaurants table, and recent activity feed.
  - **`Restaurant`** (`src/restaurant/`): safety profile with rating badge, ✓/~/✗ kitchen practices, confidence tiles, live activity, and the reviews table.
  - **`Review`** (`src/review/`): the full review form with selects, radio chips, the staff switch, textarea, and photo upload.
  - **`MyReviews`** (`src/myReviews/`): user summary, replies feed, and review history cards with photos and Edit/Delete buttons.
  - **Shared layout:** the header, navbar, and footer live in `App` (`src/app.jsx`), so they are written once instead of copied into every page.
  - **Converting the HTML:** I turned it into JSX (`className`, `htmlFor`, `dateTime`, `{/* */}` comments, self-closing tags). All the placeholders for the Google APIs, database, login, and WebSocket data are still there.
  - **CSS:** I split the old `main.css`. Rules used on more than one page (colors, header, footer, cards, buttons, form theming, tables, rating badges, live feeds) stay in `src/app.css`. Each page's own layout and details moved into its component's CSS file, which the component imports.
  - **Visual check:** I compared screenshots of every page against the old HTML version at desktop and phone widths, and they look the same.
- [X] **Router** - `App` wraps everything in a `BrowserRouter`. A `Routes` block maps each URL to a component:
  - **Routes:** `/` → `Home`, `/browse` → `Browse`, `/restaurant` → `Restaurant`, `/review` → `Review`, and `/my-reviews` → `MyReviews`. A catch-all `*` route shows a `NotFound` 404 card with a link back home.
  - **Navigation:** the navbar uses `NavLink`, so the current page's link is highlighted automatically. The logo and the links inside pages use `Link`: restaurant names, "Write a review", Cancel, Edit, Delete, and Logout. Moving between pages swaps the component without reloading the page. The header and footer stay in place.

## 🚀 React part 2: Reactivity deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [X] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits). Simon React P2 is deployed to [simon.glutenguard.click](https://simon.glutenguard.click). The GitHub link is in the home page hero and every page's footer. I made 30 commits over four days (Oct 18 to 21), one feature per commit. What I learned is in the React P2 sections of [notes.md](notes.md).
- [X] **All functionality implemented or mocked out** - Every page works without a backend. Anything that will need the service later is mocked in the browser, in functions shaped like the real calls:
  - **Data layer** (`src/data/`): `mockData.js` has the seed restaurants and reviews. `reviewStore.js` keeps reviews in `localStorage` (`getReviews`, `addReview`, `updateReview`, `deleteReview`), which stands in for the database. `places.js` has hardcoded `searchPlaces`, `getPlaceDetails`, and `getAllPlaces` functions shaped like Google Places responses. `userStore.js` keeps accounts in `localStorage`. `stats.js` has `summarize()`, which computes the average rating, the majority answer for each kitchen practice, and the confidence levels.
  - **Header (`App`)**: shows `Welcome, <name>` or `guest`, with a Logout link when logged in. The logged in user is passed to the pages as props.
  - **Home**: Create Account and Login check the accounts stored in `localStorage` and show an error for a wrong password or an existing account. When logged in, the form is replaced by a welcome card with a Logout button. The restaurant search filters as you type and shows a "no restaurants match" message when empty. Each result links to `/restaurant/:id`.
  - **Restaurant** (`/restaurant/:id`): loads the place details and its reviews, then computes the rating badge, the ✓/~/✗ kitchen practices, and the confidence tiles from the real reviews. The reviews table is newest first. An unknown id shows a "not found" card. Logged in users see "Write a review", and everyone else sees a link to log in. The Live activity viewer count and feed are mocked WebSocket updates (`setInterval`).
  - **Review** (`/review/:id`): a controlled form. The submit button stays disabled until both confidence questions are answered. Submitting saves the review under the logged in user's name and today's date, then returns to the restaurant page. Logged out users see a login prompt instead of the form. With `?edit=<reviewId>`, the form is filled with the saved review, the heading and button change to "Edit your review" and "Save changes", and only the review's author can edit it.
  - **My Reviews**: shows only the logged in user's reviews, with the count and avatar initial from that data. Delete asks for confirmation and removes the review from storage and the screen. Edit links to the review form. There is an empty state and a logged out state. The replies feed is a mocked WebSocket notification feed (`setInterval`).
  - **Browse**: the reviewed restaurants table is built from the reviews with live averages, so a new review shows up in it. The Recent activity feed is a mocked WebSocket feed (`setInterval`). The map is still an image placeholder for Google Maps.
- [X] **Hooks** - `useState` and `useEffect` are used across the app:
  - **`useState`**: the logged in user in `App`. Email, password, error, and search query in `Home`. The `place`, `reviews`, `viewers`, and `events` in `Restaurant`. One form object in `Review`. Reviews and notifications in `MyReviews`. Reviews and activity in `Browse`.
  - **`useEffect` to load data**: `Restaurant` loads the place and its reviews and reloads when the route id changes (`[id]`). `Browse` and `MyReviews` load the reviews on mount, and `MyReviews` reloads when the user changes (`[userName]`).
  - **`useEffect` with cleanup**: the three mock WebSocket feeds each start a `setInterval` and return `() => clearInterval(timer)`, so leaving the page stops the timer and the feed doesn't speed up when I come back.
  - **`useEffect` for edit prefill**: `Review` fills the form from the saved review when `?edit=` is present.
  - **Other React features**: `useParams`, `useSearchParams`, and `useNavigate` from React Router, props for passing `userName` and the login/logout handlers down, and conditional rendering for logged in vs. logged out views, empty states, and not-found states.

## 🚀 Service deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [X] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits). Simon Service is deployed to [simon.glutenguard.click](https://simon.glutenguard.click). The startup service is deployed to [startup.glutenguard.click](https://startup.glutenguard.click) with `deployService.sh`. The GitHub link is in the home page hero and every page's footer. I made 19 commits over two days (Nov 3 and 4), one feature per commit. What I learned is in the GlutenGuard Service section of [notes.md](notes.md).
- [X] **Node.js/Express HTTP service** - The backend is in `service/` with its own `package.json` (`express`, `cookie-parser`, `bcryptjs`, `uuid`), separate from the frontend's. `service/index.js` creates an Express app, parses JSON bodies with `express.json()` and cookies with `cookie-parser`, and listens on port 4000 (or a port passed on the command line). All endpoints are on an `express.Router()` mounted at `/api`.
- [X] **Static middleware for frontend** - `app.use(express.static('public'))` serves the built React app. `deployService.sh` builds the frontend into `build/public` and uploads it next to the service. Any path that isn't a file or an `/api` endpoint gets `index.html`, so refreshing on `/browse` still loads the app. During development Vite serves the frontend and `vite.config.js` proxies `/api` to port 4000.
- [X] **Calls to third party endpoints** - The Restaurant page calls the [Nominatim](https://nominatim.org/) geocoding API from the browser with `fetch` (`src/data/geocode.js`). It sends the restaurant's address and gets back coordinates. It needs no key and allows CORS. Results are cached per address, because Nominatim's policy allows about one request per second. The coordinates are shown on a map drawn with Leaflet and OpenStreetMap tiles (`src/restaurant/locationMap.jsx`). *Update: I later removed the Nominatim lookup and `geocode.js`. The coordinates now come from the Google Places API through the service (see the Google Places and Maps section below), and Leaflet still draws the map.*
- [X] **Backend service endpoints** - The service provides:
  - **Auth:** `POST /api/auth/create`, `POST /api/auth/login`, `DELETE /api/auth/logout`, `GET /api/auth/me`.
  - **Reviews:** `GET /api/reviews` (optional `restaurantId` and `userName` filters), `GET /api/reviews/:id`, `POST /api/reviews`, `PUT /api/reviews/:id`, `DELETE /api/reviews/:id`. Only the author can edit or delete a review. The server sets each review's id, author, and date, and validates the fields it accepts.
  - **Places:** `GET /api/places?q=` and `GET /api/places/:id`. They first returned mock data shaped like the Google Places API. They now call the real API (see the Google Places and Maps section below).
  - *Update: users, reviews, and tokens were kept in memory at first. The DB deliverable below moved them into MongoDB.*
- [X] **Frontend calls service endpoints** - Every function in `src/data/` (`userStore.js`, `reviewStore.js`, `places.js`) now uses `fetch` instead of `localStorage` and hardcoded data. Home search, Browse, Restaurant, Review (write and edit), and My Reviews (list and delete) all load from and save to the service. Pages fill their state from a `useEffect`, and ignore stale responses if the user moves on before an answer arrives.
- [X] **Supports registration, login, logout, and restricted endpoint** - Create Account and Login on the Home page call `/api/auth/create` and `/api/auth/login`. The service sets an `httpOnly`, `secure`, `sameSite: strict` cookie holding a random token, and Logout calls `DELETE /api/auth/logout`, which removes the token and clears the cookie. The `verifyAuth` middleware rejects requests without a valid token with a 401. It protects `GET /api/auth/me` and the review create, edit, and delete endpoints. `App` calls `/api/auth/me` on load so a refresh keeps the user logged in.
- [X] **Uses BCrypt to hash passwords** - `bcrypt.hash(password, 10)` runs when an account is created, and only the hash is stored. Login checks the password with `bcrypt.compare`.

## 🚀 Google Places and Maps (added after the Service deliverable)

The restaurant data and the Browse map now come from Google.

- **Places search and details (service):** `service/googlePlaces.js` calls the Google Places API (New). `GET /api/places?q=` uses `places:searchText`, and `GET /api/places/:id` fetches one place by its Google place ID. Both ask for only the fields they need with a field mask. A place is `{ id, name, address, location: { lat, lng } }`, and details add today's opening hours. If Google fails the service answers 502, and the frontend shows its error message.
- **Two keys:** the Places call uses a secret key in the gitignored `service/googleConfig.json`, so the browser never sees it. The map uses a separate Maps JavaScript API key in the gitignored `.env` as `VITE_GOOGLE_MAPS_KEY`. That one is visible in the browser, so it is restricted in Google Cloud to my site's addresses and to the Maps JavaScript API only.
- **Reviews store only the place ID.** Google's terms only allow keeping place IDs long term, so the name, address, and location are looked up when needed. The service keeps place details in memory for one hour so repeat requests don't call Google again. Browse and My Reviews build their restaurant lists from the place IDs in the reviews, because Google has no "list every place" call.
- **Browse map:** `src/browse/reviewMap.jsx` draws an interactive Google map with one pin for each reviewed restaurant. Clicking a pin opens its name and a **View reviews** button that goes to the restaurant page. `src/data/googleMaps.js` loads the script once.
- **Reviewer-chosen rating:** a review now has its own 1 to 5 `rating`, chosen on the review form, instead of an average of the two confidence answers.

## 🚀 AI features (added for the final demo)

### Ask AI about a photo

On the review form, after choosing a photo, **✨ Ask AI about this dish** sends it to `POST /api/analyze-photo`. The service (`service/dishAnalysis.js`) asks an OpenAI vision model where gluten could hide and what to ask the server, and streams the answer back as it is written. The answer becomes a checklist: the reviewer ticks the findings worth sharing and adds them to their comments in one short line, and the kitchen questions the answer touches on (fryer, grill, prep area, menu) get an **AI flagged this** tag. The AI never answers those questions or calls a dish safe, because a photo can't show cross-contamination.

- Logged-in users only, since every call costs money. The photo gets the same size and file-type checks as review photos and isn't saved.
- The OpenAI key is in the gitignored `service/openaiConfig.json` (`{ "apiKey": "...", "model": "gpt-5.6-terra" }`) and never reaches the browser.

### MCP server: ask Claude about GlutenGuard reviews

`mcp/server.js` is a [Model Context Protocol](https://modelcontextprotocol.io) server. Claude Desktop starts it and can then answer questions like *"Where can I eat gluten-free safely in Provo?"* from real GlutenGuard reviews. It calls the same public API the website uses, at [startup.glutenguard.click](https://startup.glutenguard.click) by default.

| Tool | What it does |
| --- | --- |
| `search_restaurants` | Searches restaurants by name or address and shows how many GlutenGuard reviews each has |
| `get_restaurant_safety` | One restaurant's safety profile: rating, fryer/grill/prep/menu answers, staff, confidence, and the latest comments |
| `list_reviewed_restaurants` | Every reviewed restaurant, highest rated first |
| `recent_reviews` | The newest reviews across the site |

Every tool is read-only. There is no tool for writing reviews, because an AI posting safety reviews under someone's name would be a bad idea, and it means the server never needs a login.

**Setup:** run `npm install` in `mcp/`, then add this to Claude Desktop's config (`~/Library/Application Support/Claude/claude_desktop_config.json`) and restart Claude Desktop. Use the full path to `node` (`which node`), since Claude Desktop doesn't load your shell's PATH.

```json
{
  "mcpServers": {
    "glutenguard": {
      "command": "/full/path/to/node",
      "args": ["/full/path/to/Fall2026Startup/mcp/server.js"]
    }
  }
}
```

Add `"env": { "GLUTENGUARD_URL": "http://localhost:4000" }` to use a local copy of the service instead. `node mcp/test-client.js` starts the server and calls every tool without Claude Desktop.

## 🚀 DB deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [X] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits). Simon DB is deployed to [simon.glutenguard.click](https://simon.glutenguard.click) with its `dbConfig.json` credentials. The startup service is deployed to [startup.glutenguard.click](https://startup.glutenguard.click) with `deployService.sh`, and the live site reads from MongoDB. The GitHub link is in the home page hero and every page's footer. I made 18 commits over two days (Nov 15 and 16), one feature per commit, including the Google Places and Maps work. What I learned is in the Startup DB section of [notes.md](notes.md).
- [X] **Stores data in MongoDB** - Reviews are stored in the `reviews` collection of a `glutenguard` database on MongoDB Atlas, so they survive a service restart. `service/database.js` connects with the credentials in the gitignored `service/dbConfig.json`, pings on startup, and exits if the connection fails. Every review endpoint uses the collection: `GET /api/reviews` uses `find` (with the optional `restaurantId` and `userName` filters), `GET /api/reviews/:id` uses `findOne`, `POST` uses `insertOne`, `PUT` uses `updateOne` with `$set`, and `DELETE` uses `deleteOne`. Only the author can edit or delete a review. Reads leave out MongoDB's `_id`. Because MongoDB has no schema, the server validates every review with `pickReviewFields` and only accepts plain strings in the query filters before anything reaches the database. The reviews collection starts empty. The restaurants themselves are not stored, since reviews only keep the Google place ID.
- [X] **Stores credentials in MongoDB** - Accounts are stored in the `users` collection as `{ email, userName, password, token }`. The password is a bcrypt hash and the plain password is never stored. Creating an account uses `insertOne`, login saves a fresh token with `updateOne` and `$set`, and logout removes it with `$unset`. `verifyAuth` finds the user by the token in the `httpOnly` cookie with `findOne`. A unique index on `email` stops two accounts from sharing an email, even if two signups arrive together. `findUser` ignores any value that isn't a string, so a login body like `{"email": {"$ne": ""}}` can't be used as a query. A wrong email and a wrong password get the same 401 message. Accounts and logins survive a service restart. What I learned is in the Startup DB section of [notes.md](notes.md).

**Tested on the live site:** I logged in, wrote a review, saw its pin on the Browse map, and ran `pm2 restart startup` on the server. After the restart I was still logged in and the review was still there.

**Fix found while testing:** testing also turned up a bug in the staff question on the review form, which I fixed. The details are in [notes.md](notes.md).

## 🚀 WebSocket deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [X] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits). Simon WebSocket is deployed to [simon.glutenguard.click](https://simon.glutenguard.click). The startup is deployed to [startup.glutenguard.click](https://startup.glutenguard.click) with `deployService.sh`. The GitHub link is in the home page hero and every page's footer. I made 15 commits over three days (Dec 5 to 7), one feature per commit. What I learned is in the Startup WebSocket section of [notes.md](notes.md).
- [X] **Backend listens for WebSocket connection** - `service/peerProxy.js` creates a `WebSocketServer` from the `ws` package on the same HTTP server Express uses, on the path `/ws`, so HTTP and WebSocket share port 4000. Every 10 seconds the server pings each connection and drops any that didn't answer the last ping, so a closed laptop or lost phone signal doesn't stay counted as a viewer. Messages over 1 KB are refused, and every socket has an `error` listener so one bad message can't crash the service. In development, `vite.config.js` proxies `/ws` to the service with `ws: true`.
- [X] **Frontend makes WebSocket connection** - `src/data/liveSocket.js` opens one connection when the app loads, shared by every page. It uses `wss` on the https site and `ws` on localhost, and reconnects every 3 seconds if the connection drops, for example during a redeploy. Pages call `subscribe()` inside a `useEffect`, and its return value is the cleanup that stops listening when the user leaves the page. After every reconnect, pages rejoin their restaurant and reload their reviews, so nothing missed while offline is lost.
- [X] **Data sent over WebSocket connection** - Messages go both ways as JSON objects with a `type`:
  - **Server to browser, `review`:** after a review is created, edited, or deleted through the REST endpoints, the server broadcasts it to every connected browser with `action: 'created' | 'updated' | 'deleted'`. It is sent only after the database write and the login and ownership checks succeed, so a browser can't fake a review over the socket.
  - **Browser to server, `view`:** a restaurant page sends the restaurant's ID when it opens and `null` when the user leaves.
  - **Server to browser, `viewers`:** whenever someone joins or leaves a restaurant, everyone on that restaurant's page gets the new count. The server does the counting.
  - **Browser to server, `writing`:** opening the review form for a new review tells the server, which tells everyone else viewing that restaurant. It is limited to one every 15 seconds per connection, and the restaurant ID is checked.
- [X] **WebSocket data displayed** - Three pages show live data without a refresh:
  - **Restaurant:** "N people are viewing this restaurant right now" from the server's count. A Live activity feed shows "Someone started writing a review" and "name posted a 4 / 5 review". New, edited, and deleted reviews update the Reviews table, the rating badge, and the kitchen-practice percentages right away.
  - **Browse Reviews:** the Recent activity feed shows "name reviewed Restaurant" for each new review, and the reviewed restaurants table and map pins update with it.
  - **My Reviews:** the "New reviews where you've reviewed" panel shows when someone else reviews a restaurant you've reviewed. Your own review list also updates when you write, edit, or delete a review in another tab.
- [X] **Application is fully functional** - Every mock is gone. The three fake `setInterval` feeds (random viewer counts, made-up users, fake "marked helpful" notifications) are replaced by the live data above. The unused `seedData.js` and placeholder image were deleted. The photo picker on the review form used to save nothing, so I built photo upload:
  - **Saving:** a review can have one JPEG, PNG, or WebP photo up to 2 MB. It is uploaded with `multer` to `PUT /api/reviews/:id/photo` and stored in a MongoDB `photos` collection.
  - **Checks:** only the review's author can add, replace, or remove it. The server checks the file's real type from its first bytes, not its name. Deleting a review deletes its photo.
  - **Display:** photos show on the restaurant page and My Reviews, and they appear and disappear live over the WebSocket like any other review change.

**Tested on the live site:** two `wss://startup.glutenguard.click/ws` connections viewing the same restaurant saw the viewer count go from 1 to 2, and the new photo endpoint answered.
