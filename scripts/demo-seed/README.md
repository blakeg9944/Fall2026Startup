# Demo data

Scripts for adding and removing sample reviews. They use `service/dbConfig.json`, which is the **same database as the live site**, so every change shows up on startup.glutenguard.click right away. Run them from the repo root.

Seed and cleanup are dry runs unless you add `--write`. Demo accounts use `<userName>@demo.glutenguard.test` emails with random passwords nobody knows, so no one can log in as them. Since the site doesn't verify emails, anyone could sign up with a demo-domain email too, so seed.js also marks every user and review it adds with `demoSeed: true`. cleanup.js only deletes documents with that marker, and no request to the site can set it.

1. `node scripts/demo-seed/backup.js` saves users, reviews and photos to `scripts/demo-seed/backups/<time>/` (gitignored, since it holds password hashes).
2. `node scripts/demo-seed/seed.js` checks `data.json` and the database, looks up each `restaurantId` with Google Places and prints the restaurant's name (it stops on an id Google doesn't know), and prints what it would add, without writing.
3. `node scripts/demo-seed/seed.js --write` adds the demo users and their reviews.
4. `node scripts/demo-seed/cleanup.js` lists the demo users, their reviews and photos. Add `--write` to delete them.

To undo everything, `node scripts/demo-seed/restore.js scripts/demo-seed/backups/<time>` shows the counts, and adding `--write` replaces all three collections with the backup. That also erases anything real people posted after the backup.

`seed.js --data <file>` uses a different data file, and `backup.js --out <dir>` saves the backup somewhere else.

Reviews belong to whoever has the userName, and the site doesn't stop two accounts from having the same one. Once demo users exist, someone who signs up as `<demo userName>@anything` can edit or delete their reviews. Keep the demo window short. cleanup.js still works in that case: it keeps that person's own reviews and deletes only the marked ones.
