// The signed-in home page (dashboard). You shouldn't need to edit this file.
// Tips for the "A tip for today" card are in the TIPS list below; add your own any time.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var api = window.Upscore.api;
  var cfg = window.UPSCORE || {};
  var QUESTIONS = window.UPSCORE_QUESTIONS || [];
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var TIPS = [
    "On Math, plug the answer choices back in. If you're stuck, testing B and C often finds the answer fastest.",
    "Read the question before the passage on short Reading & Writing questions. You'll know what to look for.",
    "Desmos is built into the Digital SAT. Graph both sides of an equation and look for where they cross.",
    "Transition questions: decide if the second sentence agrees, contrasts, or gives an example. Then pick the word.",
    "Never leave a question blank. There's no penalty for guessing on the SAT.",
    "If two answer choices say almost the same thing, neither is usually right.",
    "Percent changes multiply, they don't add. Up 25% then down 20% is back where you started.",
    "Mark hard questions and come back. Every question is worth the same, so grab the easy points first.",
    "For comma questions, read the sentence without the part between commas. It should still make sense.",
    "Sleep beats cramming. A rested brain is worth more points than one more late-night practice set."
  ];

  // ---------- small helpers ----------
  var today = new Date();
  var dayKey = today.getFullYear() + "-" + (today.getMonth() + 1) + "-" + today.getDate();
  function store(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null");
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  }
  var qKey = window.Upscore.qKey;
  function ago(s) {
    var d = new Date(String(s).replace(" ", "T") + "Z");
    var mins = Math.round((Date.now() - d) / 60000);
    if (isNaN(mins)) return "";
    if (mins < 1) return "just now";
    if (mins < 60) return mins + " min ago";
    var h = Math.round(mins / 60);
    if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
    var days = Math.round(h / 24);
    return days === 1 ? "yesterday" : days + " days ago";
  }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }

  // ---------- greeting ----------
  var hour = today.getHours();
  $("greet").textContent = hour < 5 ? "Up late" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  $("today").textContent = today.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  // ---------- live class ----------
  var DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  var classDayIdx = -1;
  var dayText = String(cfg.classDay || "").toLowerCase();
  DAYS.forEach(function (d, i) { if (dayText.indexOf(d) >= 0) classDayIdx = i; });
  var whenText = cfg.classDay || "Every week";
  var daysAway = null;
  if (classDayIdx >= 0) {
    daysAway = (classDayIdx - today.getDay() + 7) % 7;
    var name = DAYS[classDayIdx].charAt(0).toUpperCase() + DAYS[classDayIdx].slice(1);
    whenText = daysAway === 0 ? "Today" : daysAway === 1 ? "Tomorrow" : "This " + name;
  }
  $("class-when").textContent = whenText;
  if (cfg.classTime) $("class-time").textContent = cfg.classTime;
  if (cfg.classLength) $("class-length").textContent = cfg.classLength;
  $("task-class-when").textContent = daysAway === 0 ? "It's today! " + (cfg.classTime || "")
    : daysAway === 1 ? "It's tomorrow. " + (cfg.classTime || "")
    : daysAway != null ? "Next one is in " + daysAway + " days." : (cfg.classDay || "Every week") + ", free.";
  if (daysAway === 0) $("class-note").textContent = "It's class day. Bring a question you're stuck on and we'll work through it together.";

  var join = $("class-join"), joinNote = $("class-join-note"), remind = $("class-remind");
  if (cfg.classLink) {
    join.href = cfg.classLink; join.target = "_blank"; join.rel = "noopener";
    joinNote.hidden = true;
  } else {
    join.textContent = "Class link coming soon";
    join.setAttribute("aria-disabled", "true");
  }
  if (cfg.reminderFormLink) {
    remind.href = cfg.reminderFormLink; remind.target = "_blank"; remind.rel = "noopener";
  } else if (window.Upscore.calendar && window.Upscore.calendar()) {
    remind.href = window.Upscore.calendar().google; remind.textContent = "Add to my calendar";
    remind.target = "_blank"; remind.rel = "noopener";
  } else if (cfg.youtubeChannel) {
    remind.href = cfg.youtubeChannel + "?sub_confirmation=1"; remind.textContent = "Subscribe for reminders";
    remind.target = "_blank"; remind.rel = "noopener";
  } else {
    remind.hidden = true;
  }
  var yt = cfg.youtubeChannel ? cfg.youtubeChannel + "/shorts" : "https://www.youtube.com/";
  document.querySelectorAll("[data-yt]").forEach(function (a) { a.href = yt; });

  // ---------- today's plan ----------
  var plan = store("upscore-plan-" + dayKey) || {};
  function renderPlan(stats) {
    var qDone = !!(stats && stats.practiced_today) || !!plan.q;
    var items = [["task-q", qDone], ["task-short", !!plan.short], ["task-class", !!plan.cls]];
    var n = 0;
    items.forEach(function (it) {
      $(it[0]).classList.toggle("done", it[1]);
      var b = $(it[0]).querySelector("button.tick");
      if (b) b.setAttribute("aria-pressed", String(it[1]));
      if (it[1]) n++;
    });
    $("plan-count").textContent = n + "/3";
    $("plan-ring").style.strokeDashoffset = 113.1 - (113.1 * n) / 3;
    $("plan-sub").textContent = n === 3 ? "All done for today. Seriously, well done."
      : n === 0 ? "Three small things. That's all it takes."
      : n === 2 ? "One left. You've basically got this."
      : "Nice start. Two more small things.";
    return n;
  }
  function toggle(id, k) {
    var b = $(id).querySelector("button.tick");
    b.addEventListener("click", function () {
      plan[k] = !plan[k];
      store("upscore-plan-" + dayKey, plan);
      var before = renderPlan(lastStats);
      if (before === 3) celebrate();
    });
  }
  toggle("task-short", "short");
  $("task-class").querySelector(".tick").outerHTML = '<button class="tick" type="button" aria-label="Mark the live class as planned" aria-pressed="false"></button>';
  toggle("task-class", "cls");
  document.querySelector('#task-short a').addEventListener("click", function () {
    plan.short = true; store("upscore-plan-" + dayKey, plan); renderPlan(lastStats);
  });

  // ---------- tip ----------
  var tipIdx = (today.getFullYear() * 400 + today.getMonth() * 31 + today.getDate()) % TIPS.length;
  function showTip() { $("tip-text").textContent = TIPS[tipIdx % TIPS.length]; }
  $("tip-next").addEventListener("click", function () { tipIdx++; showTip(); });
  showTip();

  // ---------- progress ----------
  var lastStats = null;
  function renderStats(user, s) {
    lastStats = s;
    var acc = s.answered ? Math.round((s.correct / s.answered) * 100) : 0;
    $("acc").textContent = acc;
    $("answered").textContent = s.answered;
    $("streak").textContent = s.streak ? plural(s.streak, "day") : "–";
    $("days").textContent = s.days_practiced || 0;
    $("goal").textContent = user.target_score || "–";
    setTimeout(function () { $("acc-ring").style.strokeDashoffset = 528 - (528 * acc) / 100; }, 100);

    $("prog-sub").textContent = !s.answered ? "Your numbers will grow from your very first answer."
      : acc >= 80 ? "You're getting most of these right. Time to try harder ones?"
      : acc >= 60 ? "Solid. The explanations are where the points come from."
      : "Every wrong answer you read the explanation for is a point you'll get on test day.";

    var rates = {};
    ["math", "rw"].forEach(function (k) {
      var x = s[k] || { answered: 0, correct: 0 };
      rates[k] = x.answered ? x.correct / x.answered : null;
      $(k + "-label").textContent = x.answered ? x.correct + " of " + x.answered + " right" : "Not started yet";
      setTimeout(function () { $(k + "-bar").style.width = (x.answered ? (x.correct / x.answered) * 100 : 0) + "%"; }, 150);
    });
    var note = function (k, other) {
      if (rates[k] == null) return k === "math" ? "Try one Math question to see where you stand." : "Try one Reading & Writing question to see where you stand.";
      if (rates[other] != null && rates[k] < rates[other] - 0.1) return "This is where your next points are. Practice a few more here.";
      if (rates[k] >= 0.8) return "This is a strength. Keep it warm.";
      return "Getting there. Keep going.";
    };
    $("math-note").textContent = note("math", "rw");
    $("rw-note").textContent = note("rw", "math");

    // Recent answers
    var list = $("recent-list");
    if (s.recent && s.recent.length) {
      list.innerHTML = "";
      s.recent.forEach(function (r) {
        var li = document.createElement("li");
        var dot = document.createElement("span");
        dot.className = "dot " + (r.correct ? "ok" : "no");
        dot.textContent = r.correct ? "✓" : "✕";
        var txt = document.createElement("span");
        txt.textContent = (r.correct ? "Got a " : "Learned from a ") + (r.section === "math" ? "Math" : "Reading & Writing") + " question";
        var t = document.createElement("time");
        t.textContent = ago(r.at);
        li.appendChild(dot); li.appendChild(txt); li.appendChild(t);
        list.appendChild(li);
      });
    }

    // Mood line + chips
    var first = String(user.name || "").split(" ")[0];
    $("first-name").textContent = first ? ", " + first : "";
    var mood;
    if (!s.answered) mood = "Welcome to Upscore. Let's get your first question done. It takes about a minute, and there's an explanation either way.";
    else if (s.practiced_today && s.streak > 1) mood = "You've practiced today and you're on a " + s.streak + "-day streak. That's exactly how scores go up.";
    else if (s.practiced_today) mood = "You've already practiced today. Anything extra is a bonus.";
    else if (s.streak > 0) mood = "You're on a " + plural(s.streak, "day") + " streak. One question today keeps it going.";
    else mood = "Good to see you again. Ready for today's question? One is enough to build momentum.";
    $("mood").textContent = mood;

    var chips = $("chips");
    chips.innerHTML = "";
    function chip(text, hot) { var c = document.createElement("span"); c.textContent = text; if (hot) c.className = "hot"; chips.appendChild(c); }
    if (s.streak > 0) chip("🔥 " + plural(s.streak, "day") + " streak", true);
    if (user.target_score) chip("Goal: " + user.target_score);
    chip(plural(s.answered, "question") + " answered");
    var VOCAB_LIST = window.UPSCORE_VOCAB || [];
    var voc = s.vocab || { mastered: 0, learning: 0, words: {} };
    if (VOCAB_LIST.length) {
      chip(voc.mastered + " / " + VOCAB_LIST.length + " vocab mastered");
      if ($("vocab-label")) $("vocab-label").textContent = voc.mastered + " of " + VOCAB_LIST.length + " mastered";
      setTimeout(function () {
        if ($("vocab-bar")) $("vocab-bar").style.width = Math.round((voc.mastered / VOCAB_LIST.length) * 100) + "%";
      }, 180);
    }
    if (daysAway === 0) chip("Live class today", true);

    if (user.role === "admin") {
      if ($("nav-admin-item")) $("nav-admin-item").hidden = false;
      if ($("mobile-admin-link")) $("mobile-admin-link").hidden = false;
    }

    renderPlan(s);
  }

  // ---------- word of the day ----------
  var VOCAB_ALL = window.UPSCORE_VOCAB || [];
  var wotdIdx = VOCAB_ALL.length ? (today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate()) % VOCAB_ALL.length : 0;
  function renderWotd() {
    if (!VOCAB_ALL.length || !$("wotd-word")) return;
    var w = VOCAB_ALL[wotdIdx % VOCAB_ALL.length];
    $("wotd-word").textContent = w.word;
    $("wotd-pos").textContent = w.pos;
    $("wotd-phonetic").textContent = w.phonetic;
    $("wotd-cat").textContent = w.category;
    $("wotd-def").textContent = w.definition;
    $("wotd-ex").textContent = "“" + w.example + "”";
    $("wotd-tip").textContent = w.satTip;
    var words = (lastStats && lastStats.vocab && lastStats.vocab.words) || {};
    var done = words[w.word.toLowerCase()] === "mastered";
    var btn = $("wotd-master");
    if (btn) {
      btn.textContent = done ? "✓ Mastered" : "✓ I know this word";
      btn.disabled = done;
    }
  }
  if ($("wotd-next")) {
    $("wotd-next").addEventListener("click", function () {
      wotdIdx = (wotdIdx + 1) % Math.max(1, VOCAB_ALL.length);
      renderWotd();
    });
  }
  if ($("wotd-master")) {
    $("wotd-master").addEventListener("click", function () {
      if (!VOCAB_ALL.length) return;
      var w = VOCAB_ALL[wotdIdx % VOCAB_ALL.length];
      api("/api/vocab", { word: w.word, status: "mastered" })
        .then(function () { return api("/api/me"); })
        .then(function (d) {
          if (d && d.user) {
            renderStats(d.user, d.stats);
            renderWotd();
          }
        })
        .catch(function () {});
    });
  }

  // ---------- question of the day ----------
  var shown = null;
  function pickQuestion(stats, skip) {
    if (!QUESTIONS.length) return null;
    var done = (stats && stats.keys) || {};
    var start = (today.getFullYear() * 372 + today.getMonth() * 31 + today.getDate()) % QUESTIONS.length;
    for (var i = 0; i < QUESTIONS.length; i++) {
      var q = QUESTIONS[(start + i + (skip || 0)) % QUESTIONS.length];
      if (!(qKey(q) in done) && q !== shown) return q;
    }
    // All done: offer one they missed, or any.
    for (var j = 0; j < QUESTIONS.length; j++) {
      var m = QUESTIONS[(start + j) % QUESTIONS.length];
      if (done[qKey(m)] === false && m !== shown) return m;
    }
    return QUESTIONS[(start + (skip || 0)) % QUESTIONS.length];
  }
  function showQuestion(user) {
    var box = $("qotd-box");
    var q = pickQuestion(lastStats);
    box.innerHTML = "";
    $("qotd-after").hidden = true;
    if (!q) { box.innerHTML = '<p class="empty">No questions yet. Check back soon.</p>'; return; }
    shown = q;
    var allDone = lastStats && Object.keys(lastStats.keys || {}).length >= QUESTIONS.length;
    $("qotd-sub").textContent = allDone ? "You've tried every question so far. Here's one to try again." : "Take your time. There's an explanation either way.";
    box.appendChild(window.UpscoreQuestion(q, null, function (ok) {
      plan.q = true; store("upscore-plan-" + dayKey, plan);
      $("qotd-msg").textContent = ok
        ? ["Yes! Nailed it.", "Correct. You made that look easy.", "That's the one. Nice work."][Math.floor(Math.random() * 3)]
        : "Not this time, and that's fine. Read the explanation once, and this type will feel easier next time.";
      $("qotd-after").hidden = false;
      if (ok) celebrate();
      api("/api/progress", { key: qKey(q), section: q.section, correct: ok })
        .then(function () { return api("/api/me"); })
        .then(function (d) { if (d.user) renderStats(d.user, d.stats); })
        .catch(function () { renderPlan(lastStats); });
    }));
  }
  $("qotd-next").addEventListener("click", function () {
    showQuestion();
    $("qotd").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  });

  // ---------- a little celebration ----------
  function celebrate() {
    if (reduced) return;
    var cv = $("confetti"), ctx = cv.getContext("2d");
    var W = cv.width = window.innerWidth, H = cv.height = window.innerHeight;
    var colors = ["#d4f238", "#10b981", "#d9532f", "#0e1013", "#2563eb"];
    var bits = [];
    for (var i = 0; i < 120; i++) {
      bits.push({ x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.45, vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 10,
        r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        c: colors[i % colors.length] });
    }
    var t0 = performance.now();
    (function frame(t) {
      ctx.clearRect(0, 0, W, H);
      bits.forEach(function (b) {
        b.vy += 0.35; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
      });
      if (t - t0 < 2200) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
    })(t0);
  }

  // ---------- load ----------
  window.Upscore.me.then(function (d) {
    if (!d || !d.user) { location.replace("/login?next=/dashboard"); return; }
    renderStats(d.user, d.stats || { answered: 0, correct: 0, keys: {}, recent: [], streak: 0, vocab: { mastered: 0, learning: 0, words: {} } });
    showQuestion();
    renderWotd();
  });
  // Answers given before signing up (homepage quick check, practice page) were just saved: refresh.
  document.addEventListener("upscore:synced", function () {
    api("/api/me").then(function (d) {
      if (!d.user) return;
      renderStats(d.user, d.stats);
      renderWotd();
      if (shown && d.stats && d.stats.keys && window.Upscore.qKey(shown) in d.stats.keys) showQuestion();
    }).catch(function () {});
  });
})();
