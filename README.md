# Upscore

Free Digital SAT prep website: a free weekly live class, YouTube Shorts, and practice questions.

## How to update the site

Everything you'll usually change is in two files inside `public/`:

- `public/config.js`: class day/time, your Google Meet or Zoom link, YouTube channel link, and the IDs of your latest Shorts.
- `public/questions.js`: the practice questions (copy a block to add a new one).

Save, commit, and push to `main`. Cloudflare deploys it automatically in about a minute.

## How it's hosted

Cloudflare Workers serves the files in `public/` as static assets (see `wrangler.jsonc`). There is no build step.
