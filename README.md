# Upscore

Free Digital SAT prep website: a free weekly live class, YouTube Shorts, and practice questions.

## How to update the site

Everything you'll usually change is in two files inside `public/`:

- `public/config.js`: class day/time (and optional time zone), your Google Meet or Zoom link, YouTube channel link, and the IDs of your latest Shorts.
  The homepage countdown, "Add to calendar" button and the dashboard all read the class day and time from here.
- `public/questions.js`: the practice questions (copy a block to add a new one).

Save, commit, and push to `main`. Cloudflare deploys it automatically in about a minute.

## Design

Colors and fonts are set at the top of `public/styles.css`. Animations and the menu live in `public/ui.js`. The homepage's "Try one now" box shows the first question in `public/questions.js`.

## Homepage features

- **Countdown + Add to calendar**: worked out from `classDay`, `classTime` and `classTimeZone` in `config.js`.
  Students can add the weekly class to Google Calendar or Apple/Outlook (.ics file) with a 30-minute reminder.
- **Reminder list**: students type their email under the live class. You see the list at `/admin` → "Reminder list",
  with a "Copy all emails" button. Before each class, paste them into BCC and send the class link.
  (If you set `reminderFormLink` in `config.js`, a "Get a reminder" button opens your Google Form instead.)
- **"Send it in"**: students send questions they're stuck on. They appear at `/admin` → "Questions sent in",
  where you can mark them done after the live class.
- **The Digital SAT, decoded**: the test format, timing and topic weights (from the College Board's published specs).
- **5-question quick check**: uses the first Math and Reading & Writing questions in `questions.js`, alternating.
  Answers given before signing up are saved to the student's account as soon as they create one.

## Accounts

Students can create a free account (`/signup.html`) to save practice answers and see their progress (`/dashboard`).
On `/account` they can change their name, goal score and password, or delete their account and its data.
Admins see every account at `/admin.html`, can make other people admin, and can reset passwords.

- The account API lives in `worker/index.js` and stores data in a Cloudflare D1 database called `upscore-db`
  (tables are created automatically on first use).
- The admin is whoever signs up or logs in with the owner's email. Only a SHA-256 fingerprint of that email is in
  the code (`ADMIN_EMAIL_SHA256`). You can also set an `ADMIN_EMAIL` variable in the Cloudflare dashboard.
- Passwords are never stored, only salted PBKDF2 hashes.

## How it's hosted

Cloudflare Workers serves the files in `public/` as static assets, and `worker/index.js` handles `/api/...` (see `wrangler.jsonc`). There is no build step.
