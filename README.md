# Upscore

Free Digital SAT prep website: a free weekly live class, YouTube Shorts, and practice questions.

## How to update the site

Everything you'll usually change is in two files inside `public/`:

- `public/config.js`: class day/time, your Google Meet or Zoom link, YouTube channel link, and the IDs of your latest Shorts.
- `public/questions.js`: the practice questions (copy a block to add a new one).

Save, commit, and push to `main`. Cloudflare deploys it automatically in about a minute.

## Design

Colors and fonts are set at the top of `public/styles.css`. Animations and the menu live in `public/ui.js`. The homepage's "Try one now" box shows the first question in `public/questions.js`.

## Accounts

Students can create a free account (`/signup.html`) to save practice answers and see their progress (`/account.html`).
Admins see every account at `/admin.html`, can make other people admin, and can reset passwords.

- The account API lives in `worker/index.js` and stores data in a Cloudflare D1 database called `upscore-db`
  (Cloudflare creates it automatically on the first deploy; tables are created on first use).
- The admin is whoever signs up or logs in with the owner's email. Only a SHA-256 fingerprint of that email is in
  the code (`ADMIN_EMAIL_SHA256`). You can also set an `ADMIN_EMAIL` variable in the Cloudflare dashboard.
- Passwords are never stored, only salted PBKDF2 hashes.

## How it's hosted

Cloudflare Workers serves the files in `public/` as static assets, and `worker/index.js` handles `/api/...` (see `wrangler.jsonc`). There is no build step.
