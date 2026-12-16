// Upscore Worker: serves the website from public/ and a small accounts API.
// The database is Cloudflare D1, connected in wrangler.jsonc as "DB".
// Tables are created automatically the first time the API is used. They start with "up_"
// so they can safely share a database with another project.
//
//   POST /api/signup            {name, email, password}  -> create account and log in
//   POST /api/login             {email, password}        -> log in
//   POST /api/logout                                     -> log out
//   GET  /api/me                                         -> who is logged in (or null) + practice stats
//   POST /api/password          {current, password}      -> change your password
//   POST /api/progress          {key, section, correct}  -> save a practice answer (logged in)
//   POST /api/vocab             {word, status}           -> save vocab mastery status (logged in)
//   POST /api/profile           {name, target_score}     -> update your name / goal score (logged in)
//   POST /api/account/delete    {password}               -> delete your account and its data (logged in)
//   POST /api/remind            {email, name}            -> join the live-class reminder list
//   POST /api/ask               {question, name, section} -> send a question to answer in the live class
//   GET  /api/admin/stats                                -> rich analytics, trends, breakdowns + accounts (admins only)
//   GET  /api/admin/user?id=N                            -> detailed student profile & activity (admins only)
//   GET  /api/admin/inbox                                -> sent-in questions + reminder list (admins only)
//   POST /api/admin/ask         {id, status}             -> mark a sent-in question done / new / deleted (admins only)
//   POST /api/admin/role        {id, role}               -> make someone admin / user (admins only)
//   POST /api/admin/password    {id, password}           -> set a new password for someone (admins only)
//   POST /api/admin/reminder/delete {id}                 -> remove a reminder subscriber (admins only)
//   POST /api/admin/user/delete {id}                     -> delete a student account (admins only)
//
// Passwords are never stored: only a salted PBKDF2-SHA256 hash.
//
// WHO IS ADMIN: the account whose email matches ADMIN_EMAIL_SHA256 below becomes admin when
// it signs up or logs in. Only a fingerprint (SHA-256) of the email is kept here, so the email
// itself isn't public. You can also set an ADMIN_EMAIL variable in the Cloudflare dashboard.

const ADMIN_EMAIL_SHA256 = "125bd31b339668ef15b0d98a578b9da553a674ff523c4741ec46153213742768";
const SESSION_COOKIE = "up_session";
const SESSION_DAYS = 30;
const PBKDF2_ITERATIONS = 100000; // the most Cloudflare Workers allows

const SETUP = [
  `CREATE TABLE IF NOT EXISTS up_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    target_score INTEGER,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    last_login_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS up_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS up_progress (
    user_id INTEGER NOT NULL,
    question_key TEXT NOT NULL,
    section TEXT NOT NULL,
    correct INTEGER NOT NULL,
    answered_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, question_key)
  )`,
  `CREATE TABLE IF NOT EXISTS up_vocab (
    user_id INTEGER NOT NULL,
    word TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'learning',
    reviews INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, word)
  )`,
  `CREATE TABLE IF NOT EXISTS up_reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    name TEXT,
    ip_hash TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS up_asks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    section TEXT,
    question TEXT NOT NULL,
    user_id INTEGER,
    status TEXT NOT NULL DEFAULT 'new',
    ip_hash TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,
];

let setupDone = false;
async function ensureTables(env) {
  if (setupDone) return;
  await env.DB.batch(SETUP.map((sql) => env.DB.prepare(sql)));
  setupDone = true;
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });
}

// ---------- crypto helpers ----------
const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const randomHex = (bytes) => toHex(crypto.getRandomValues(new Uint8Array(bytes)));

async function hashPassword(password, saltHex) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS },
    key,
    256
  );
  return toHex(bits);
}

const sha256 = async (text) => toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function isAdminEmail(email, env) {
  if (env.ADMIN_EMAIL && email === String(env.ADMIN_EMAIL).trim().toLowerCase()) return true;
  return safeEqual(await sha256(email), ADMIN_EMAIL_SHA256);
}

// ---------- sessions ----------
function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

const sessionCookie = (token, maxAge) =>
  `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

async function startSession(env, userId) {
  const token = randomHex(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO up_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(
      await sha256(token),
      userId,
      expires
    ),
    env.DB.prepare("UPDATE up_users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?").bind(userId),
  ]);
  return sessionCookie(token, SESSION_DAYS * 86400);
}

async function currentUser(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.role, u.target_score, u.created_at
       FROM up_sessions s JOIN up_users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`
  )
    .bind(await sha256(token), new Date().toISOString())
    .first();
}

const publicUser = (u) =>
  u
    ? { id: u.id, name: u.name, email: u.email, role: u.role, target_score: u.target_score, created_at: u.created_at }
    : null;

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const pwError = (p) => (p.length < 8 || p.length > 200 ? "Your password needs at least 8 characters." : null);

async function stats(env, userId) {
  const rows = await env.DB.prepare(
    "SELECT section, COUNT(*) AS answered, SUM(correct) AS correct FROM up_progress WHERE user_id = ? GROUP BY section"
  )
    .bind(userId)
    .all();
  const out = { answered: 0, correct: 0, math: { answered: 0, correct: 0 }, rw: { answered: 0, correct: 0 }, keys: {} };
  for (const r of rows.results) {
    const s = r.section === "math" ? "math" : "rw";
    out[s].answered += r.answered;
    out[s].correct += r.correct || 0;
    out.answered += r.answered;
    out.correct += r.correct || 0;
  }
  const keys = await env.DB.prepare(
    "SELECT question_key, section, correct, answered_at FROM up_progress WHERE user_id = ? ORDER BY answered_at DESC"
  )
    .bind(userId)
    .all();
  const days = new Set();
  for (const k of keys.results) {
    out.keys[k.question_key] = k.correct === 1;
    days.add(String(k.answered_at).slice(0, 10));
  }
  out.recent = keys.results.slice(0, 6).map((k) => ({
    key: k.question_key,
    section: k.section,
    correct: k.correct === 1,
    at: k.answered_at,
  }));
  // Streak: days in a row (ending today or yesterday, UTC) with at least one answer.
  let streak = 0;
  const day = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  if (!days.has(iso(day))) day.setUTCDate(day.getUTCDate() - 1);
  while (days.has(iso(day))) {
    streak++;
    day.setUTCDate(day.getUTCDate() - 1);
  }
  out.streak = streak;
  out.practiced_today = days.has(iso(new Date()));
  out.days_practiced = days.size;

  const vocabRows = await env.DB.prepare(
    "SELECT word, status, reviews, updated_at FROM up_vocab WHERE user_id = ? ORDER BY updated_at DESC"
  )
    .bind(userId)
    .all();
  const vocab = { mastered: 0, learning: 0, total_reviews: 0, words: {} };
  for (const v of vocabRows.results) {
    vocab.words[v.word] = v.status;
    vocab.total_reviews += v.reviews || 0;
    if (v.status === "mastered") vocab.mastered++;
    else vocab.learning++;
  }
  out.vocab = vocab;
  return out;
}

// ---------- routes ----------
async function signup(request, env) {
  const body = await readJson(request);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  let target = parseInt(body?.target_score, 10);
  if (!(target >= 400 && target <= 1600)) target = null;
  if (!name || name.length > 100) return json({ error: "Please enter your name (up to 100 letters)." }, 400);
  if (!EMAIL_RE.test(email) || email.length > 200) return json({ error: "Please enter a valid email address." }, 400);
  if (pwError(password)) return json({ error: pwError(password) }, 400);

  const exists = await env.DB.prepare("SELECT id FROM up_users WHERE email = ?").bind(email).first();
  if (exists) return json({ error: "An account with this email already exists. Try logging in." }, 409);

  const salt = randomHex(16);
  const hash = await hashPassword(password, salt);
  const role = (await isAdminEmail(email, env)) ? "admin" : "user";
  let result;
  try {
    result = await env.DB.prepare(
      "INSERT INTO up_users (name, email, password_hash, password_salt, role, target_score) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(name, email, hash, salt, role, target)
      .run();
  } catch {
    return json({ error: "An account with this email already exists. Try logging in." }, 409);
  }
  const id = result.meta.last_row_id;
  const cookie = await startSession(env, id);
  const user = await env.DB.prepare("SELECT * FROM up_users WHERE id = ?").bind(id).first();
  return json({ user: publicUser(user) }, 201, { "set-cookie": cookie });
}

async function login(request, env) {
  const body = await readJson(request);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const wrong = json({ error: "That email and password don’t match. Please try again." }, 401);
  if (!email || !password || password.length > 200) return wrong;

  const user = await env.DB.prepare("SELECT * FROM up_users WHERE email = ?").bind(email).first();
  if (!user) {
    await hashPassword(password, randomHex(16)); // same timing whether or not the email exists
    return wrong;
  }
  if (!safeEqual(await hashPassword(password, user.password_salt), user.password_hash)) return wrong;

  if (user.role !== "admin" && (await isAdminEmail(email, env))) {
    await env.DB.prepare("UPDATE up_users SET role = 'admin' WHERE id = ?").bind(user.id).run();
    user.role = "admin";
  }
  const cookie = await startSession(env, user.id);
  return json({ user: publicUser(user) }, 200, { "set-cookie": cookie });
}

async function logout(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (token && /^[0-9a-f]{64}$/.test(token)) {
    await env.DB.prepare("DELETE FROM up_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  }
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}

async function me(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ user: null });
  return json({ user: publicUser(user), stats: await stats(env, user.id) });
}

async function changePassword(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please log in." }, 401);
  const body = await readJson(request);
  const current = String(body?.current ?? "");
  const password = String(body?.password ?? "");
  if (pwError(password)) return json({ error: "Your new password needs at least 8 characters." }, 400);
  const row = await env.DB.prepare("SELECT password_hash, password_salt FROM up_users WHERE id = ?").bind(user.id).first();
  if (!safeEqual(await hashPassword(current, row.password_salt), row.password_hash)) {
    return json({ error: "Your current password isn’t right." }, 401);
  }
  const salt = randomHex(16);
  await env.DB.prepare("UPDATE up_users SET password_hash = ?, password_salt = ? WHERE id = ?")
    .bind(await hashPassword(password, salt), salt, user.id)
    .run();
  return json({ ok: true });
}

async function saveProgress(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please log in." }, 401);
  const body = await readJson(request);
  const key = String(body?.key ?? "").slice(0, 80);
  const section = body?.section === "math" ? "math" : "rw";
  const correct = body?.correct ? 1 : 0;
  if (!key) return json({ error: "Missing question." }, 400);
  await env.DB.prepare(
    `INSERT INTO up_progress (user_id, question_key, section, correct) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, question_key) DO UPDATE SET correct = excluded.correct, answered_at = CURRENT_TIMESTAMP`
  )
    .bind(user.id, key, section, correct)
    .run();
  return json({ ok: true });
}

async function saveVocab(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please log in." }, 401);
  const body = await readJson(request);
  const word = String(body?.word ?? "").trim().toLowerCase().slice(0, 60);
  const status = body?.status === "mastered" ? "mastered" : body?.status === "reset" ? "reset" : "learning";
  if (!word) return json({ error: "Missing word." }, 400);
  if (status === "reset") {
    await env.DB.prepare("DELETE FROM up_vocab WHERE user_id = ? AND word = ?").bind(user.id, word).run();
    return json({ ok: true });
  }
  await env.DB.prepare(
    `INSERT INTO up_vocab (user_id, word, status, reviews) VALUES (?, ?, ?, 1)
     ON CONFLICT(user_id, word) DO UPDATE SET status = excluded.status, reviews = up_vocab.reviews + 1, updated_at = CURRENT_TIMESTAMP`
  )
    .bind(user.id, word, status)
    .run();
  return json({ ok: true });
}

async function updateProfile(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please log in." }, 401);
  const body = await readJson(request);
  const name = String(body?.name ?? "").trim();
  let target = parseInt(body?.target_score, 10);
  if (!(target >= 400 && target <= 1600)) target = null;
  if (!name || name.length > 100) return json({ error: "Please enter your name (up to 100 letters)." }, 400);
  await env.DB.prepare("UPDATE up_users SET name = ?, target_score = ? WHERE id = ?").bind(name, target, user.id).run();
  return json({ user: publicUser({ ...user, name, target_score: target }) });
}

async function deleteAccount(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please log in." }, 401);
  const body = await readJson(request);
  const password = String(body?.password ?? "");
  const row = await env.DB.prepare("SELECT password_hash, password_salt FROM up_users WHERE id = ?").bind(user.id).first();
  if (!password || !safeEqual(await hashPassword(password, row.password_salt), row.password_hash)) {
    return json({ error: "That password isn’t right." }, 401);
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM up_progress WHERE user_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM up_vocab WHERE user_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM up_sessions WHERE user_id = ?").bind(user.id),
    env.DB.prepare("UPDATE up_asks SET user_id = NULL WHERE user_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM up_users WHERE id = ?").bind(user.id),
  ]);
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}

// A fingerprint of the visitor's IP address (never the address itself), used to stop spam.
const ipHash = async (request) => (await sha256("up-ip:" + (request.headers.get("cf-connecting-ip") || "local"))).slice(0, 32);

async function tooMany(env, table, hash, limit) {
  const since = new Date(Date.now() - 3600e3).toISOString().replace("T", " ").slice(0, 19);
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ip_hash = ? AND created_at >= ?`).bind(hash, since).first();
  return row.n >= limit;
}

async function remind(request, env) {
  const body = await readJson(request);
  if (body?.website) return json({ ok: true }); // a hidden field only bots fill in
  const email = String(body?.email ?? "").trim().toLowerCase();
  const name = String(body?.name ?? "").trim().slice(0, 100) || null;
  if (!EMAIL_RE.test(email) || email.length > 200) return json({ error: "Please enter a valid email address." }, 400);
  const hash = await ipHash(request);
  if (await tooMany(env, "up_reminders", hash, 10)) return json({ error: "Too many tries. Please wait a bit and try again." }, 429);
  await env.DB.prepare(
    "INSERT INTO up_reminders (email, name, ip_hash) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET name = COALESCE(excluded.name, up_reminders.name)"
  )
    .bind(email, name, hash)
    .run();
  return json({ ok: true });
}

async function ask(request, env) {
  const body = await readJson(request);
  if (body?.website) return json({ ok: true });
  const question = String(body?.question ?? "").trim();
  const name = String(body?.name ?? "").trim().slice(0, 100) || null;
  const section = ["math", "rw"].includes(body?.section) ? body.section : null;
  if (question.length < 10) return json({ error: "Tell us a little more about the question (at least 10 characters)." }, 400);
  if (question.length > 2000) return json({ error: "That’s a long one! Please keep it under 2,000 characters." }, 400);
  const hash = await ipHash(request);
  if (await tooMany(env, "up_asks", hash, 8)) return json({ error: "Too many questions in a row. Please wait a bit and try again." }, 429);
  const user = await currentUser(request, env);
  await env.DB.prepare("INSERT INTO up_asks (name, section, question, user_id, ip_hash) VALUES (?, ?, ?, ?, ?)")
    .bind(name || (user ? user.name : null), section, question, user ? user.id : null, hash)
    .run();
  return json({ ok: true }, 201);
}

async function requireAdmin(request, env) {
  const user = await currentUser(request, env);
  if (!user) return [null, json({ error: "Please log in." }, 401)];
  if (user.role !== "admin") return [null, json({ error: "Admins only." }, 403)];
  return [user, null];
}

async function adminStats(request, env) {
  const [, denied] = await requireAdmin(request, env);
  if (denied) return denied;
  const nowDate = new Date();
  const now = nowDate.toISOString();
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString().replace("T", " ").slice(0, 19);
  const todayStr = nowDate.toISOString().slice(0, 10);

  const [
    userSummary,
    activeSessions,
    active7d,
    progressSummary,
    vocabSummary,
    asksSummary,
    remindersCount,
    recentUsers,
    questionStats,
    vocabStats,
    dailySignups,
    dailyAnswers,
    dailyVocab,
    recentSignups,
    recentAnswers,
    recentAsks,
    recentReminders,
  ] = await env.DB.batch([
    env.DB.prepare(
      `SELECT COUNT(*) AS n,
              SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS admins,
              SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new_week,
              SUM(CASE WHEN substr(created_at, 1, 10) = ? THEN 1 ELSE 0 END) AS new_today,
              ROUND(AVG(target_score)) AS avg_target
         FROM up_users`
    ).bind(weekAgo, todayStr),
    env.DB.prepare("SELECT COUNT(DISTINCT user_id) AS n FROM up_sessions WHERE expires_at > ?").bind(now),
    env.DB.prepare(
      `SELECT COUNT(DISTINCT uid) AS n FROM (
         SELECT id AS uid FROM up_users WHERE last_login_at >= ?
         UNION
         SELECT user_id AS uid FROM up_progress WHERE answered_at >= ?
         UNION
         SELECT user_id AS uid FROM up_vocab WHERE updated_at >= ?
       )`
    ).bind(weekAgo, weekAgo, weekAgo),
    env.DB.prepare(
      `SELECT COUNT(*) AS n,
              SUM(correct) AS c,
              SUM(CASE WHEN section = 'math' THEN 1 ELSE 0 END) AS math_n,
              SUM(CASE WHEN section = 'math' THEN correct ELSE 0 END) AS math_c,
              SUM(CASE WHEN section = 'rw' THEN 1 ELSE 0 END) AS rw_n,
              SUM(CASE WHEN section = 'rw' THEN correct ELSE 0 END) AS rw_c
         FROM up_progress`
    ),
    env.DB.prepare(
      `SELECT COUNT(*) AS n,
              SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END) AS mastered,
              SUM(CASE WHEN status != 'mastered' THEN 1 ELSE 0 END) AS learning,
              COALESCE(SUM(reviews), 0) AS reviews,
              COUNT(DISTINCT user_id) AS users
         FROM up_vocab`
    ),
    env.DB.prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS open_n,
              SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done_n
         FROM up_asks`
    ),
    env.DB.prepare("SELECT COUNT(*) AS n FROM up_reminders"),
    env.DB.prepare(
      `SELECT u.id, u.name, u.email, u.role, u.target_score, u.created_at, u.last_login_at,
              (SELECT COUNT(*) FROM up_progress p WHERE p.user_id = u.id) AS answered,
              (SELECT COALESCE(SUM(p.correct), 0) FROM up_progress p WHERE p.user_id = u.id) AS correct,
              (SELECT COUNT(*) FROM up_progress p WHERE p.user_id = u.id AND p.section = 'math') AS math_answered,
              (SELECT COALESCE(SUM(p.correct), 0) FROM up_progress p WHERE p.user_id = u.id AND p.section = 'math') AS math_correct,
              (SELECT COUNT(*) FROM up_progress p WHERE p.user_id = u.id AND p.section = 'rw') AS rw_answered,
              (SELECT COALESCE(SUM(p.correct), 0) FROM up_progress p WHERE p.user_id = u.id AND p.section = 'rw') AS rw_correct,
              (SELECT COUNT(*) FROM up_vocab v WHERE v.user_id = u.id AND v.status = 'mastered') AS vocab_mastered,
              (SELECT COUNT(*) FROM up_vocab v WHERE v.user_id = u.id AND v.status != 'mastered') AS vocab_learning,
              (SELECT COUNT(*) FROM up_asks a WHERE a.user_id = u.id) AS asks_count,
              (SELECT COUNT(*) FROM up_sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS active_sessions,
              (SELECT MAX(ts) FROM (
                 SELECT u.last_login_at AS ts
                 UNION ALL SELECT MAX(answered_at) FROM up_progress WHERE user_id = u.id
                 UNION ALL SELECT MAX(updated_at) FROM up_vocab WHERE user_id = u.id
              )) AS last_active_at
         FROM up_users u ORDER BY u.id DESC LIMIT 200`
    ).bind(now),
    env.DB.prepare(
      `SELECT question_key, section, COUNT(*) AS attempts, SUM(correct) AS correct
         FROM up_progress
        GROUP BY question_key, section
        ORDER BY (CAST(SUM(correct) AS REAL) / COUNT(*)) ASC, attempts DESC
        LIMIT 25`
    ),
    env.DB.prepare(
      `SELECT word,
              SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END) AS mastered,
              SUM(CASE WHEN status != 'mastered' THEN 1 ELSE 0 END) AS learning,
              COALESCE(SUM(reviews), 0) AS reviews
         FROM up_vocab
        GROUP BY word
        ORDER BY learning DESC, reviews DESC
        LIMIT 20`
    ),
    env.DB.prepare(
      "SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS n FROM up_users WHERE created_at >= ? GROUP BY day"
    ).bind(weekAgo),
    env.DB.prepare(
      "SELECT substr(answered_at, 1, 10) AS day, COUNT(*) AS n FROM up_progress WHERE answered_at >= ? GROUP BY day"
    ).bind(weekAgo),
    env.DB.prepare(
      "SELECT substr(updated_at, 1, 10) AS day, COUNT(*) AS n FROM up_vocab WHERE updated_at >= ? GROUP BY day"
    ).bind(weekAgo),
    env.DB.prepare("SELECT id, name, email, created_at AS at FROM up_users ORDER BY id DESC LIMIT 8"),
    env.DB.prepare(
      `SELECT u.name, p.section, p.correct, p.question_key, p.answered_at AS at
         FROM up_progress p JOIN up_users u ON u.id = p.user_id
        ORDER BY p.answered_at DESC LIMIT 10`
    ),
    env.DB.prepare("SELECT id, name, section, status, question, created_at AS at FROM up_asks ORDER BY id DESC LIMIT 6"),
    env.DB.prepare("SELECT id, email, name, created_at AS at FROM up_reminders ORDER BY id DESC LIMIT 6"),
  ]);

  await env.DB.prepare("DELETE FROM up_sessions WHERE expires_at <= ?").bind(now).run();

  // Build dense 7-day trend array (oldest -> today)
  const mapByDay = (rows) => {
    const m = {};
    for (const r of rows) m[r.day] = r.n;
    return m;
  };
  const sMap = mapByDay(dailySignups.results);
  const aMap = mapByDay(dailyAnswers.results);
  const vMap = mapByDay(dailyVocab.results);
  const daily_activity = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    daily_activity.push({
      day: d,
      signups: sMap[d] || 0,
      answers: aMap[d] || 0,
      vocab: vMap[d] || 0,
    });
  }

  // Merge recent activity stream
  const feed = [];
  for (const r of recentSignups.results) {
    feed.push({ type: "signup", actor: r.name, detail: "Created an account (" + r.email + ")", at: r.at });
  }
  for (const r of recentAnswers.results) {
    feed.push({
      type: "answer",
      actor: r.name,
      section: r.section,
      correct: r.correct === 1,
      detail: (r.correct === 1 ? "Answered a " : "Missed a ") + (r.section === "math" ? "Math" : "R&W") + " question",
      at: r.at,
    });
  }
  for (const r of recentAsks.results) {
    feed.push({
      type: "ask",
      actor: r.name || "Anonymous",
      section: r.section,
      detail: "Sent a live-class question: " + String(r.question).slice(0, 80) + (r.question.length > 80 ? "…" : ""),
      at: r.at,
    });
  }
  for (const r of recentReminders.results) {
    feed.push({ type: "reminder", actor: r.name || r.email, detail: "Joined the live-class reminder list", at: r.at });
  }
  feed.sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));

  const us = userSummary.results[0] || {};
  const ps = progressSummary.results[0] || {};
  const vs = vocabSummary.results[0] || {};
  const as = asksSummary.results[0] || {};
  const totalAnswers = ps.n || 0;
  const totalCorrect = ps.c || 0;

  return json({
    generated_at: now,
    totals: {
      users: us.n || 0,
      admins: us.admins || 0,
      new_this_week: us.new_week || 0,
      new_today: us.new_today || 0,
      avg_target_score: us.avg_target || null,
      logged_in: activeSessions.results[0]?.n || 0,
      active_7d: active7d.results[0]?.n || 0,
      answers: totalAnswers,
      correct: totalCorrect,
      accuracy_pct: totalAnswers ? Math.round((totalCorrect / totalAnswers) * 100) : 0,
      math_answers: ps.math_n || 0,
      math_correct: ps.math_c || 0,
      rw_answers: ps.rw_n || 0,
      rw_correct: ps.rw_c || 0,
      vocab_mastered: vs.mastered || 0,
      vocab_learning: vs.learning || 0,
      vocab_reviews: vs.reviews || 0,
      vocab_users: vs.users || 0,
      new_questions: as.open_n || 0,
      done_questions: as.done_n || 0,
      total_questions: as.total || 0,
      reminders: remindersCount.results[0]?.n || 0,
    },
    daily_activity,
    question_stats: questionStats.results,
    vocab_stats: vocabStats.results,
    recent_activity: feed.slice(0, 20),
    users: recentUsers.results,
  });
}

async function adminUser(request, env) {
  const [, denied] = await requireAdmin(request, env);
  if (denied) return denied;
  const url = new URL(request.url);
  const id = parseInt(url.searchParams.get("id"), 10);
  if (!id) return json({ error: "Missing student id." }, 400);
  const now = new Date().toISOString();
  const [userRow, sessionsRow, progressRows, vocabRows, asksRows] = await env.DB.batch([
    env.DB.prepare("SELECT id, name, email, role, target_score, created_at, last_login_at FROM up_users WHERE id = ?").bind(id),
    env.DB.prepare("SELECT COUNT(*) AS n FROM up_sessions WHERE user_id = ? AND expires_at > ?").bind(id, now),
    env.DB.prepare(
      "SELECT question_key, section, correct, answered_at FROM up_progress WHERE user_id = ? ORDER BY answered_at DESC LIMIT 30"
    ).bind(id),
    env.DB.prepare(
      "SELECT word, status, reviews, updated_at FROM up_vocab WHERE user_id = ? ORDER BY status = 'mastered' DESC, updated_at DESC LIMIT 50"
    ).bind(id),
    env.DB.prepare(
      "SELECT id, section, question, status, created_at FROM up_asks WHERE user_id = ? ORDER BY id DESC LIMIT 15"
    ).bind(id),
  ]);
  const user = userRow.results[0];
  if (!user) return json({ error: "Student not found." }, 404);
  return json({
    user,
    active_sessions: sessionsRow.results[0]?.n || 0,
    stats: await stats(env, id),
    progress: progressRows.results,
    vocab: vocabRows.results,
    asks: asksRows.results,
  });
}

async function adminRole(request, env) {
  const [admin, denied] = await requireAdmin(request, env);
  if (denied) return denied;
  const body = await readJson(request);
  const id = parseInt(body?.id, 10);
  const role = body?.role === "admin" ? "admin" : "user";
  if (!id) return json({ error: "Missing account." }, 400);
  if (id === admin.id && role !== "admin") return json({ error: "You can’t remove your own admin access." }, 400);
  await env.DB.prepare("UPDATE up_users SET role = ? WHERE id = ?").bind(role, id).run();
  return json({ ok: true });
}

async function adminResetPassword(request, env) {
  const [, denied] = await requireAdmin(request, env);
  if (denied) return denied;
  const body = await readJson(request);
  const id = parseInt(body?.id, 10);
  const password = String(body?.password ?? "");
  if (!id) return json({ error: "Missing account." }, 400);
  if (pwError(password)) return json({ error: pwError(password) }, 400);
  const salt = randomHex(16);
  await env.DB.batch([
    env.DB.prepare("UPDATE up_users SET password_hash = ?, password_salt = ? WHERE id = ?").bind(
      await hashPassword(password, salt),
      salt,
      id
    ),
    env.DB.prepare("DELETE FROM up_sessions WHERE user_id = ?").bind(id),
  ]);
  return json({ ok: true });
}

async function adminDeleteUser(request, env) {
  const [admin, denied] = await requireAdmin(request, env);
  if (denied) return denied;
  const body = await readJson(request);
  const id = parseInt(body?.id, 10);
  if (!id) return json({ error: "Missing account." }, 400);
  if (id === admin.id) return json({ error: "You can’t delete your own admin account from here." }, 400);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM up_progress WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM up_vocab WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM up_sessions WHERE user_id = ?").bind(id),
    env.DB.prepare("UPDATE up_asks SET user_id = NULL WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM up_users WHERE id = ?").bind(id),
  ]);
  return json({ ok: true });
}

async function adminInbox(request, env) {
  const [, denied] = await requireAdmin(request, env);
  if (denied) return denied;
  const [asks, reminders] = await env.DB.batch([
    env.DB.prepare("SELECT id, name, section, question, status, user_id, created_at FROM up_asks ORDER BY status = 'done', id DESC LIMIT 200"),
    env.DB.prepare("SELECT id, email, name, created_at FROM up_reminders ORDER BY id DESC"),
  ]);
  return json({ asks: asks.results, reminders: reminders.results });
}

async function adminAsk(request, env) {
  const [, denied] = await requireAdmin(request, env);
  if (denied) return denied;
  const body = await readJson(request);
  const id = parseInt(body?.id, 10);
  if (!id) return json({ error: "Missing question." }, 400);
  if (body?.status === "deleted") {
    await env.DB.prepare("DELETE FROM up_asks WHERE id = ?").bind(id).run();
  } else {
    await env.DB.prepare("UPDATE up_asks SET status = ? WHERE id = ?").bind(body?.status === "done" ? "done" : "new", id).run();
  }
  return json({ ok: true });
}

async function adminDeleteReminder(request, env) {
  const [, denied] = await requireAdmin(request, env);
  if (denied) return denied;
  const body = await readJson(request);
  const id = parseInt(body?.id, 10);
  if (!id) return json({ error: "Missing reminder." }, 400);
  await env.DB.prepare("DELETE FROM up_reminders WHERE id = ?").bind(id).run();
  return json({ ok: true });
}

const ROUTES = {
  "POST /api/signup": signup,
  "POST /api/login": login,
  "POST /api/logout": logout,
  "GET /api/me": me,
  "POST /api/password": changePassword,
  "POST /api/progress": saveProgress,
  "POST /api/vocab": saveVocab,
  "POST /api/profile": updateProfile,
  "POST /api/account/delete": deleteAccount,
  "POST /api/remind": remind,
  "POST /api/ask": ask,
  "GET /api/admin/stats": adminStats,
  "GET /api/admin/user": adminUser,
  "POST /api/admin/role": adminRole,
  "POST /api/admin/password": adminResetPassword,
  "POST /api/admin/user/delete": adminDeleteUser,
  "GET /api/admin/inbox": adminInbox,
  "POST /api/admin/ask": adminAsk,
  "POST /api/admin/reminder/delete": adminDeleteReminder,
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // The landing page is for visitors. Signed-in students go straight to their dashboard.
    if (url.pathname === "/" || url.pathname === "/index.html") {
      if (env.DB && readCookie(request, SESSION_COOKIE) && !url.searchParams.has("landing")) {
        try {
          await ensureTables(env);
          if (await currentUser(request, env)) {
            return new Response(null, { status: 302, headers: { location: "/dashboard", "cache-control": "no-store" } });
          }
        } catch (err) {
          console.error("Landing check failed", err);
        }
      }
      return env.ASSETS.fetch(request);
    }
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

    const handler = ROUTES[`${request.method} ${url.pathname}`];
    if (!handler) return json({ error: "Not found" }, 404);
    // Forms must come from our own site (stops other sites posting on a visitor's behalf).
    if (request.method === "POST") {
      const origin = request.headers.get("origin");
      if (origin && origin !== url.origin) return json({ error: "Not allowed" }, 403);
    }
    if (!env.DB) return json({ error: "Accounts aren’t switched on yet (no database connected)." }, 503);
    try {
      await ensureTables(env);
      return await handler(request, env);
    } catch (err) {
      console.error("API error", err);
      return json({ error: "Something went wrong on our side. Please try again." }, 500);
    }
  },
};
