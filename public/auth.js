// Sign up, log in, account and admin pages. You shouldn't need to edit this file.
(function () {
  var api = window.Upscore.api;
  var $ = function (id) { return document.getElementById(id); };

  function showError(box, msg) {
    if (!box) return;
    box.textContent = msg;
    box.classList.remove("show");
    void box.offsetWidth; // restart the shake animation
    box.classList.add("show");
  }
  function busy(btn, on) {
    if (btn) { btn.classList.toggle("loading", on); btn.disabled = on; }
  }
  function nextUrl() {
    var n = new URLSearchParams(location.search).get("next");
    return n && /^\/[a-z0-9\-\/.#]*$/i.test(n) ? n : "/dashboard";
  }
  function niceDate(s) {
    if (!s) return "–";
    var d = new Date(String(s).replace(" ", "T") + (String(s).indexOf("Z") < 0 && String(s).length <= 19 ? "Z" : ""));
    return isNaN(d) ? s : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  // Show / hide password buttons
  document.querySelectorAll("[data-peek]").forEach(function (b) {
    var input = $(b.getAttribute("data-peek"));
    b.addEventListener("click", function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      b.textContent = show ? "Hide" : "Show";
    });
  });

  // ---------- Sign up ----------
  var signup = $("signup-form");
  if (signup) {
    var pw = $("password"), meter = $("strength"), label = $("strength-label");
    var words = ["", "Too weak", "Okay", "Good", "Strong"];
    pw.addEventListener("input", function () {
      var v = pw.value, s = 0;
      if (v.length >= 8) s++;
      if (v.length >= 12) s++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
      if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) s++;
      if (v.length < 8) s = v ? 1 : 0;
      meter.setAttribute("data-s", s);
      label.textContent = v ? words[s] + (v.length < 8 ? ": use at least 8 characters." : ".") : "Use 8+ characters. Mixing words, numbers and symbols makes it stronger.";
    });
    var range = $("target"), num = $("target-num");
    range.addEventListener("input", function () { num.textContent = range.value; });

    signup.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("form-error"), btn = signup.querySelector("[type=submit]");
      var name = $("name").value.trim(), email = $("email").value.trim();
      if (!name) return showError(err, "Please enter your name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError(err, "Please enter a valid email address.");
      if (pw.value.length < 8) return showError(err, "Your password needs at least 8 characters.");
      err.classList.remove("show");
      busy(btn, true);
      api("/api/signup", { name: name, email: email, password: pw.value, target_score: range.value })
        .then(function () { location.href = nextUrl(); })
        .catch(function (x) { showError(err, x.message); busy(btn, false); });
    });
  }

  // ---------- Log in ----------
  var login = $("login-form");
  if (login) {
    login.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("form-error"), btn = login.querySelector("[type=submit]");
      var email = $("email").value.trim(), password = $("password").value;
      if (!email || !password) return showError(err, "Please enter your email and password.");
      err.classList.remove("show");
      busy(btn, true);
      api("/api/login", { email: email, password: password })
        .then(function () { location.href = nextUrl(); })
        .catch(function (x) { showError(err, x.message); busy(btn, false); });
    });
  }

  // Already logged in? Skip the forms.
  if (signup || login) {
    window.Upscore.me.then(function (d) { if (d && d.user) location.replace(nextUrl()); });
  }

  function requireUser(cb) {
    window.Upscore.me.then(function (d) {
      if (!d || !d.user) { location.replace("/login?next=" + encodeURIComponent(location.pathname)); return; }
      cb(d);
    });
  }

  // ---------- Account ----------
  if ($("pw-form")) {
    var pRange = $("p-target"), pNum = $("p-target-num");
    pRange.addEventListener("input", function () { pNum.textContent = pRange.value; });
    requireUser(function (d) {
      var u = d.user;
      $("p-name").value = u.name;
      if (u.target_score) { pRange.value = u.target_score; pNum.textContent = u.target_score; }
      $("d-email").textContent = u.email;
      $("d-since").textContent = niceDate(u.created_at);
      if (u.role === "admin") $("admin-link").hidden = false;
    });

    var pf = $("profile-form");
    pf.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("profile-error"), ok = $("profile-ok"), btn = pf.querySelector("[type=submit]");
      ok.classList.remove("show");
      var name = $("p-name").value.trim();
      if (!name) return showError(err, "Please enter your name.");
      err.classList.remove("show");
      busy(btn, true);
      api("/api/profile", { name: name, target_score: pRange.value })
        .then(function (r) {
          ok.classList.add("show");
          var first = String(r.user.name).split(" ")[0];
          document.querySelectorAll(".nav-name").forEach(function (n) { n.textContent = first; });
          document.querySelectorAll(".nav-account .avatar").forEach(function (a) { a.textContent = first.charAt(0).toUpperCase(); });
        })
        .catch(function (x) { showError(err, x.message); })
        .finally(function () { busy(btn, false); });
    });

    var df = $("delete-form");
    df.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("delete-error"), btn = df.querySelector("[type=submit]");
      if (!$("del-pw").value) return showError(err, "Please type your password to confirm.");
      if (!confirm("Delete your Upscore account and all your saved answers? This can't be undone.")) return;
      err.classList.remove("show");
      busy(btn, true);
      api("/api/account/delete", { password: $("del-pw").value })
        .then(function () { location.href = "/?landing"; })
        .catch(function (x) { showError(err, x.message); busy(btn, false); });
    });

    var pwf = $("pw-form");
    pwf.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("pw-error"), ok = $("pw-ok"), btn = pwf.querySelector("[type=submit]");
      ok.classList.remove("show");
      if ($("newpw").value.length < 8) return showError(err, "Your new password needs at least 8 characters.");
      err.classList.remove("show");
      busy(btn, true);
      api("/api/password", { current: $("current").value, password: $("newpw").value })
        .then(function () { ok.classList.add("show"); pwf.reset(); })
        .catch(function (x) { showError(err, x.message); })
        .finally(function () { busy(btn, false); });
    });
  }

  // ---------- Admin ----------
  if ($("user-rows")) {
    var QUESTIONS = window.UPSCORE_QUESTIONS || [];
    var VOCAB = window.UPSCORE_VOCAB || [];
    var qLookup = {};
    QUESTIONS.forEach(function (q, idx) {
      if (window.Upscore && window.Upscore.qKey) qLookup[window.Upscore.qKey(q)] = { q: q, idx: idx + 1 };
    });
    var vLookup = {};
    VOCAB.forEach(function (v) { vLookup[v.word.toLowerCase()] = v; });

    function relTime(s) {
      if (!s) return "–";
      var d = new Date(String(s).replace(" ", "T") + (String(s).indexOf("Z") < 0 && String(s).length <= 19 ? "Z" : ""));
      if (isNaN(d)) return s;
      var mins = Math.round((Date.now() - d.getTime()) / 60000);
      if (mins < 1) return "just now";
      if (mins < 60) return mins + "m ago";
      var hrs = Math.round(mins / 60);
      if (hrs < 24) return hrs + "h ago";
      var days = Math.round(hrs / 24);
      if (days < 14) return days + "d ago";
      return niceDate(s);
    }

    function csvEscape(v) {
      var str = String(v == null ? "" : v);
      return /[",\n]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str;
    }
    function downloadCsv(filename, headers, rows) {
      var lines = [headers.map(csvEscape).join(",")].concat(rows.map(function (r) { return r.map(csvEscape).join(","); }));
      var blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }

    var allUsers = [];
    var allAsks = [];
    var allReminders = [];
    var userFilter = "all";
    var userSearch = "";
    var userSort = "newest";
    var askStatus = "all";
    var askSec = "all";
    var askSearch = "";
    var remSearch = "";

    function renderActivityChart(days) {
      var wrap = $("activity-chart");
      if (!wrap) return;
      if (!days || !days.length) { wrap.innerHTML = '<p class="empty">No activity recorded yet.</p>'; return; }
      var maxVal = 1;
      days.forEach(function (d) {
        var total = d.answers + d.vocab + d.signups;
        if (total > maxVal) maxVal = total;
      });
      wrap.innerHTML = "";
      var bars = document.createElement("div");
      bars.className = "ac-bars";
      days.forEach(function (d) {
        var total = d.answers + d.vocab + d.signups;
        var col = document.createElement("div");
        col.className = "ac-col";
        col.title = d.day + ": " + d.answers + " answers, " + d.vocab + " vocab, " + d.signups + " signups";

        var topNum = document.createElement("span");
        topNum.className = "ac-num mono";
        topNum.textContent = total || "0";

        var track = document.createElement("div");
        track.className = "ac-track";
        var stack = document.createElement("div");
        stack.className = "ac-stack";
        stack.style.height = Math.max(total ? 8 : 2, Math.round((total / maxVal) * 100)) + "%";

        if (d.signups) {
          var s1 = document.createElement("i");
          s1.className = "ac-seg lg-usr";
          s1.style.flexGrow = d.signups;
          stack.appendChild(s1);
        }
        if (d.vocab) {
          var s2 = document.createElement("i");
          s2.className = "ac-seg lg-voc";
          s2.style.flexGrow = d.vocab;
          stack.appendChild(s2);
        }
        if (d.answers) {
          var s3 = document.createElement("i");
          s3.className = "ac-seg lg-ans";
          s3.style.flexGrow = d.answers;
          stack.appendChild(s3);
        }
        track.appendChild(stack);

        var lbl = document.createElement("span");
        lbl.className = "ac-day";
        var dt = new Date(d.day + "T12:00:00Z");
        lbl.textContent = isNaN(dt) ? d.day.slice(5) : dt.toLocaleDateString(undefined, { weekday: "short" });

        col.appendChild(topNum);
        col.appendChild(track);
        col.appendChild(lbl);
        bars.appendChild(col);
      });
      wrap.appendChild(bars);
    }

    function renderHardQuestions(rows) {
      var host = $("hard-questions");
      if (!host) return;
      host.innerHTML = "";
      if (!rows || !rows.length) {
        host.innerHTML = '<p class="empty">No practice answers recorded yet. Once students answer questions, the trickiest ones appear here.</p>';
        return;
      }
      rows.slice(0, 6).forEach(function (r) {
        var pct = r.attempts ? Math.round((r.correct / r.attempts) * 100) : 0;
        var info = qLookup[r.question_key];
        var item = document.createElement("div");
        item.className = "insight-row";
        var left = document.createElement("div");
        left.className = "insight-main";
        var tags = document.createElement("div");
        tags.className = "insight-tags";
        var sec = document.createElement("span");
        sec.className = "tag " + (r.section === "math" ? "sec-math" : "sec-rw");
        sec.textContent = r.section === "math" ? "Math" : "R&W";
        tags.appendChild(sec);
        if (info && info.q.topic) {
          var tp = document.createElement("span"); tp.className = "tag"; tp.textContent = info.q.topic; tags.appendChild(tp);
        }
        if (info && info.q.level) {
          var lv = document.createElement("span"); lv.className = "tag level"; lv.textContent = info.q.level; tags.appendChild(lv);
        }
        var title = document.createElement("p");
        title.className = "insight-title";
        title.textContent = info ? (info.q.passage ? info.q.passage.slice(0, 95) + "…" : info.q.prompt.slice(0, 105)) : ("Question " + r.question_key);
        left.appendChild(tags);
        left.appendChild(title);

        var right = document.createElement("div");
        right.className = "insight-stat";
        var big = document.createElement("b");
        big.className = "mono " + (pct < 50 ? "is-bad" : pct < 75 ? "is-warn" : "is-good");
        big.textContent = pct + "%";
        var sub = document.createElement("small");
        sub.textContent = r.correct + "/" + r.attempts + " right";
        right.appendChild(big);
        right.appendChild(sub);

        item.appendChild(left);
        item.appendChild(right);
        host.appendChild(item);
      });
    }

    function renderHardVocab(rows) {
      var host = $("hard-vocab");
      if (!host) return;
      host.innerHTML = "";
      if (!rows || !rows.length) {
        host.innerHTML = '<p class="empty">No vocab study sessions yet. As students flip flashcards or take Context Quizzes, tough words appear here.</p>';
        return;
      }
      rows.slice(0, 6).forEach(function (r) {
        var meta = vLookup[String(r.word).toLowerCase()];
        var item = document.createElement("div");
        item.className = "insight-row";
        var left = document.createElement("div");
        left.className = "insight-main";
        var h = document.createElement("div");
        h.className = "insight-tags";
        var wb = document.createElement("b"); wb.textContent = r.word; h.appendChild(wb);
        if (meta) {
          var cat = document.createElement("span"); cat.className = "tag"; cat.textContent = meta.category; h.appendChild(cat);
        }
        var def = document.createElement("p");
        def.className = "insight-title";
        def.textContent = meta ? meta.definition : (r.reviews + " total reviews");
        left.appendChild(h);
        left.appendChild(def);

        var right = document.createElement("div");
        right.className = "insight-stat";
        var big = document.createElement("b");
        big.className = "mono";
        big.textContent = r.learning + " reviewing";
        var sub = document.createElement("small");
        sub.textContent = r.mastered + " mastered · " + r.reviews + " rev";
        right.appendChild(big);
        right.appendChild(sub);

        item.appendChild(left);
        item.appendChild(right);
        host.appendChild(item);
      });
    }

    function renderFeed(items) {
      var ul = $("activity-feed");
      if (!ul) return;
      ul.innerHTML = "";
      if (!items || !items.length) {
        ul.innerHTML = '<li class="empty">No recent events yet.</li>';
        return;
      }
      items.slice(0, 14).forEach(function (ev) {
        var li = document.createElement("li");
        var badge = document.createElement("span");
        badge.className = "af-dot af-" + ev.type + (ev.type === "answer" ? (ev.correct ? " ok" : " no") : "");
        badge.textContent = ev.type === "signup" ? "+" : ev.type === "ask" ? "?" : ev.type === "reminder" ? "✉" : (ev.correct ? "✓" : "✕");
        var body = document.createElement("div");
        var who = document.createElement("b"); who.textContent = ev.actor || "Student";
        var txt = document.createElement("span"); txt.textContent = " — " + ev.detail;
        body.appendChild(who); body.appendChild(txt);
        var tm = document.createElement("time"); tm.textContent = relTime(ev.at);
        li.appendChild(badge); li.appendChild(body); li.appendChild(tm);
        ul.appendChild(li);
      });
    }

    function renderUsers() {
      var body = $("user-rows");
      var q = userSearch.trim().toLowerCase();
      var list = allUsers.filter(function (u) {
        if (userFilter === "admin" && u.role !== "admin") return false;
        if (userFilter === "practiced" && !(u.answered > 0)) return false;
        if (userFilter === "vocab" && !((u.vocab_mastered || 0) + (u.vocab_learning || 0) > 0)) return false;
        if (q && (String(u.name) + " " + String(u.email)).toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
      list.sort(function (a, b) {
        if (userSort === "answers") return (b.answered || 0) - (a.answered || 0);
        if (userSort === "accuracy") {
          var pa = a.answered ? a.correct / a.answered : -1;
          var pb = b.answered ? b.correct / b.answered : -1;
          return pb - pa;
        }
        if (userSort === "vocab") return (b.vocab_mastered || 0) - (a.vocab_mastered || 0);
        if (userSort === "goal") return (b.target_score || 0) - (a.target_score || 0);
        return (b.id || 0) - (a.id || 0);
      });

      body.innerHTML = "";
      if (!list.length) {
        body.innerHTML = '<tr><td colspan="8" class="loading-block">No students match those filters.</td></tr>';
        return;
      }
      list.forEach(function (u) {
        var tr = document.createElement("tr");
        function td(text, cls) { var c = document.createElement("td"); c.textContent = text; if (cls) c.className = cls; tr.appendChild(c); return c; }

        // Student cell (clickable to inspect)
        var stu = td("");
        var nameBtn = document.createElement("button");
        nameBtn.type = "button";
        nameBtn.className = "stu-name-btn";
        nameBtn.textContent = u.name;
        nameBtn.addEventListener("click", function () { openStudentDrawer(u.id); });
        var emailLine = document.createElement("div");
        emailLine.className = "stu-email";
        emailLine.textContent = u.email;
        stu.appendChild(nameBtn);
        stu.appendChild(emailLine);

        // Role
        var r = td("");
        var pill = document.createElement("span");
        pill.className = "role " + u.role;
        pill.textContent = u.role;
        r.appendChild(pill);
        if (u.active_sessions > 0) {
          var live = document.createElement("span");
          live.className = "online-badge";
          live.textContent = "online";
          r.appendChild(live);
        }

        // Goal
        td(u.target_score || "–", "num mono");

        // Practice + accuracy bar
        var pr = td("");
        var acc = u.answered ? Math.round((u.correct / u.answered) * 100) : null;
        var prTop = document.createElement("div");
        prTop.className = "mini-acc-top mono";
        prTop.textContent = u.answered ? (u.answered + " Qs · " + acc + "%") : "No answers";
        pr.appendChild(prTop);
        if (u.answered) {
          var bar = document.createElement("div");
          bar.className = "mini-acc-bar";
          var fill = document.createElement("i");
          fill.style.width = acc + "%";
          bar.appendChild(fill);
          pr.appendChild(bar);
        }

        // Math / R&W split
        var split = td("", "mono");
        var mTxt = u.math_answered ? ("M " + u.math_correct + "/" + u.math_answered) : "M –";
        var rwTxt = u.rw_answered ? ("RW " + u.rw_correct + "/" + u.rw_answered) : "RW –";
        split.textContent = mTxt + " · " + rwTxt;

        // Vocab
        var voc = td("", "num mono");
        voc.textContent = (u.vocab_mastered || 0) + (u.vocab_learning ? " (+" + u.vocab_learning + ")" : "");

        // Last active
        var la = td("");
        la.textContent = relTime(u.last_active_at || u.last_login_at || u.created_at);
        la.title = "Joined: " + niceDate(u.created_at);

        // Actions
        var actions = td("");
        actions.style.whiteSpace = "nowrap";
        var inspect = document.createElement("button");
        inspect.className = "mini-btn"; inspect.type = "button"; inspect.textContent = "Details";
        inspect.addEventListener("click", function () { openStudentDrawer(u.id); });

        var b = document.createElement("button");
        b.className = "mini-btn"; b.type = "button"; b.style.marginLeft = ".3rem";
        b.textContent = u.role === "admin" ? "− Admin" : "+ Admin";
        b.addEventListener("click", function () {
          api("/api/admin/role", { id: u.id, role: u.role === "admin" ? "user" : "admin" }).then(load).catch(function (x) { alert(x.message); });
        });

        var rp = document.createElement("button");
        rp.className = "mini-btn"; rp.type = "button"; rp.textContent = "Reset PW"; rp.style.marginLeft = ".3rem";
        rp.addEventListener("click", function () {
          var np = prompt("New password for " + u.name + " (at least 8 characters):");
          if (!np) return;
          api("/api/admin/password", { id: u.id, password: np })
            .then(function () { alert("Password updated. Tell " + u.name + " their new password."); })
            .catch(function (x) { alert(x.message); });
        });

        actions.appendChild(inspect);
        actions.appendChild(b);
        actions.appendChild(rp);
        body.appendChild(tr);
      });
    }

    // Student detail drawer
    var drawer = $("student-drawer");
    var closeDrawer = function () { if (drawer) drawer.hidden = true; };
    if ($("drawer-close")) $("drawer-close").addEventListener("click", closeDrawer);
    if (drawer) drawer.addEventListener("click", function (e) { if (e.target === drawer) closeDrawer(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer && !drawer.hidden) closeDrawer(); });

    function openStudentDrawer(id) {
      if (!drawer) return;
      drawer.hidden = false;
      $("drawer-name").textContent = "Loading…";
      $("drawer-email").textContent = "";
      $("drawer-body").innerHTML = '<p class="loading-block">Fetching student record…</p>';

      api("/api/admin/user?id=" + encodeURIComponent(id)).then(function (d) {
        var u = d.user, s = d.stats || {};
        $("drawer-role-line").textContent = (u.role === "admin" ? "Admin" : "Student") + " · Joined " + niceDate(u.created_at) + " · " + (d.active_sessions || 0) + " active session" + (d.active_sessions === 1 ? "" : "s");
        $("drawer-name").textContent = u.name;
        $("drawer-email").textContent = u.email + (u.target_score ? " · Goal " + u.target_score : "");

        var wrap = $("drawer-body");
        wrap.innerHTML = "";

        // Summary grid
        var acc = s.answered ? Math.round((s.correct / s.answered) * 100) : 0;
        var mAcc = s.math && s.math.answered ? Math.round((s.math.correct / s.math.answered) * 100) : 0;
        var rwAcc = s.rw && s.rw.answered ? Math.round((s.rw.correct / s.rw.answered) * 100) : 0;
        var voc = s.vocab || { mastered: 0, learning: 0, total_reviews: 0 };

        var grid = document.createElement("div");
        grid.className = "drawer-kpis";
        [
          ["Accuracy", s.answered ? (acc + "%") : "–", s.correct + "/" + s.answered + " right"],
          ["Streak", s.streak ? (s.streak + "d") : "0d", (s.days_practiced || 0) + " days active"],
          ["Math", s.math && s.math.answered ? (mAcc + "%") : "–", (s.math ? s.math.correct + "/" + s.math.answered : "0/0")],
          ["R&W", s.rw && s.rw.answered ? (rwAcc + "%") : "–", (s.rw ? s.rw.correct + "/" + s.rw.answered : "0/0")],
          ["Vocab", voc.mastered + " mastered", voc.learning + " reviewing · " + voc.total_reviews + " rev"],
          ["Last login", relTime(u.last_login_at), niceDate(u.last_login_at)],
        ].forEach(function (k) {
          var box = document.createElement("div");
          box.className = "dk-box";
          var dt = document.createElement("small"); dt.textContent = k[0];
          var bv = document.createElement("b"); bv.className = "mono"; bv.textContent = k[1];
          var sp = document.createElement("span"); sp.textContent = k[2];
          box.appendChild(dt); box.appendChild(bv); box.appendChild(sp);
          grid.appendChild(box);
        });
        wrap.appendChild(grid);

        // Vocab chips
        var vSec = document.createElement("div");
        vSec.className = "drawer-sec";
        var vh = document.createElement("h3"); vh.textContent = "Vocabulary progress (" + d.vocab.length + ")";
        vSec.appendChild(vh);
        if (!d.vocab.length) {
          var ve = document.createElement("p"); ve.className = "empty"; ve.textContent = "Has not studied vocabulary yet."; vSec.appendChild(ve);
        } else {
          var vList = document.createElement("div"); vList.className = "drawer-chips";
          d.vocab.forEach(function (v) {
            var ch = document.createElement("span");
            ch.className = "tag " + (v.status === "mastered" ? "done" : "level");
            ch.textContent = v.word + " (" + v.reviews + "×)";
            vList.appendChild(ch);
          });
          vSec.appendChild(vList);
        }
        wrap.appendChild(vSec);

        // Recent practice answers
        var pSec = document.createElement("div");
        pSec.className = "drawer-sec";
        var ph = document.createElement("h3"); ph.textContent = "Recent practice answers (" + d.progress.length + ")";
        pSec.appendChild(ph);
        if (!d.progress.length) {
          var pe = document.createElement("p"); pe.className = "empty"; pe.textContent = "No saved practice answers yet."; pSec.appendChild(pe);
        } else {
          var pul = document.createElement("ul"); pul.className = "recent-list";
          d.progress.slice(0, 12).forEach(function (p) {
            var li = document.createElement("li");
            var dot = document.createElement("span");
            dot.className = "dot " + (p.correct ? "ok" : "no");
            dot.textContent = p.correct ? "✓" : "✕";
            var info = qLookup[p.question_key];
            var txt = document.createElement("span");
            txt.textContent = info ? ((p.section === "math" ? "Math · " : "R&W · ") + (info.q.topic || "Question #" + info.idx)) : ((p.section === "math" ? "Math" : "R&W") + " (" + p.question_key + ")");
            var tm = document.createElement("time"); tm.textContent = relTime(p.answered_at);
            li.appendChild(dot); li.appendChild(txt); li.appendChild(tm);
            pul.appendChild(li);
          });
          pSec.appendChild(pul);
        }
        wrap.appendChild(pSec);

        // Questions sent in
        if (d.asks && d.asks.length) {
          var aSec = document.createElement("div");
          aSec.className = "drawer-sec";
          var ah = document.createElement("h3"); ah.textContent = "Questions sent for live class (" + d.asks.length + ")";
          aSec.appendChild(ah);
          d.asks.forEach(function (a) {
            var p = document.createElement("p"); p.className = "drawer-ask";
            p.textContent = "[" + a.status + "] " + a.question;
            aSec.appendChild(p);
          });
          wrap.appendChild(aSec);
        }

        // Danger delete action for non-self accounts
        var foot = document.createElement("div");
        foot.className = "drawer-foot";
        var delBtn = document.createElement("button");
        delBtn.type = "button"; delBtn.className = "btn btn-danger btn-sm";
        delBtn.textContent = "Delete account";
        delBtn.addEventListener("click", function () {
          if (!confirm("Permanently delete " + u.name + " (" + u.email + ") and all their progress?")) return;
          api("/api/admin/user/delete", { id: u.id }).then(function () { closeDrawer(); load(); }).catch(function (x) { alert(x.message); });
        });
        foot.appendChild(delBtn);
        wrap.appendChild(foot);
      }).catch(function (x) {
        $("drawer-body").innerHTML = '<p class="empty">' + x.message + "</p>";
      });
    }

    function renderAsks() {
      var list = $("ask-list");
      var q = askSearch.trim().toLowerCase();
      var items = allAsks.filter(function (a) {
        if (askStatus !== "all" && a.status !== askStatus) return false;
        if (askSec !== "all" && a.section !== askSec) return false;
        if (q && (String(a.name || "") + " " + String(a.question || "")).toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
      list.innerHTML = "";
      if (!items.length) {
        list.innerHTML = '<p class="empty">No matching questions. Students submit these from "Send it in" on the homepage.</p>';
        return;
      }
      items.forEach(function (a) {
        var item = document.createElement("article");
        item.className = "ask-item" + (a.status === "done" ? " done" : "");
        var meta = document.createElement("div"); meta.className = "ask-meta";
        var who = document.createElement("b"); who.textContent = a.name || "Anonymous";
        var sec = document.createElement("span"); sec.className = "tag " + (a.section === "math" ? "sec-math" : a.section === "rw" ? "sec-rw" : "");
        sec.textContent = a.section === "math" ? "Math" : a.section === "rw" ? "Reading & Writing" : "General";
        var st = document.createElement("span"); st.className = "tag " + (a.status === "done" ? "done" : "level");
        st.textContent = a.status === "done" ? "Done" : "Open";
        var when = document.createElement("span"); when.textContent = relTime(a.created_at) + " · " + niceDate(a.created_at);
        meta.appendChild(who); meta.appendChild(sec); meta.appendChild(st); meta.appendChild(when);
        var txt = document.createElement("p"); txt.className = "ask-text"; txt.textContent = a.question;
        var act = document.createElement("div"); act.className = "ask-actions";
        var done = document.createElement("button"); done.type = "button"; done.className = "mini-btn";
        done.textContent = a.status === "done" ? "Reopen" : "✓ Mark done";
        done.addEventListener("click", function () { api("/api/admin/ask", { id: a.id, status: a.status === "done" ? "new" : "done" }).then(function () { loadInbox(); load(); }); });
        var cp = document.createElement("button"); cp.type = "button"; cp.className = "mini-btn"; cp.textContent = "Copy text";
        cp.addEventListener("click", function () {
          (navigator.clipboard ? navigator.clipboard.writeText(a.question) : Promise.reject()).then(function () {
            cp.textContent = "Copied"; setTimeout(function () { cp.textContent = "Copy text"; }, 1800);
          }).catch(function () { prompt("Copy question:", a.question); });
        });
        var del = document.createElement("button"); del.type = "button"; del.className = "mini-btn"; del.textContent = "Delete";
        del.addEventListener("click", function () {
          if (!confirm("Delete this question?")) return;
          api("/api/admin/ask", { id: a.id, status: "deleted" }).then(function () { loadInbox(); load(); });
        });
        act.appendChild(done); act.appendChild(cp); act.appendChild(del);
        item.appendChild(meta); item.appendChild(txt); item.appendChild(act);
        list.appendChild(item);
      });
    }

    function renderReminders() {
      var rows = $("reminder-rows");
      var q = remSearch.trim().toLowerCase();
      var items = allReminders.filter(function (r) {
        if (!q) return true;
        return (String(r.email) + " " + String(r.name || "")).toLowerCase().indexOf(q) >= 0;
      });
      rows.innerHTML = "";
      if (!items.length) {
        rows.innerHTML = '<tr><td colspan="4" class="loading-block">No matching reminder subscribers.</td></tr>';
        return;
      }
      items.forEach(function (r) {
        var tr = document.createElement("tr");
        [r.email, r.name || "–", niceDate(r.created_at) + " (" + relTime(r.created_at) + ")"].forEach(function (v) {
          var td = document.createElement("td"); td.textContent = v; tr.appendChild(td);
        });
        var act = document.createElement("td");
        act.style.textAlign = "right";
        var rm = document.createElement("button"); rm.type = "button"; rm.className = "mini-btn"; rm.textContent = "Remove";
        rm.addEventListener("click", function () {
          if (!confirm("Remove " + r.email + " from the reminder list?")) return;
          api("/api/admin/reminder/delete", { id: r.id }).then(function () { loadInbox(); load(); });
        });
        act.appendChild(rm);
        tr.appendChild(act);
        rows.appendChild(tr);
      });
    }

    function renderDiagnostics() {
      var cfg = window.UPSCORE || {};
      var cDiag = $("config-diag");
      if (cDiag) {
        var shortsWithId = (cfg.shorts || []).filter(function (s) { return !!s.id; }).length;
        var rows = [
          ["Class schedule", (cfg.classDay || "Not set") + " · " + (cfg.classTime || "Not set"), !!cfg.classDay && !!cfg.classTime],
          ["Class time zone", cfg.classTimeZone || "Student local time (not pinned)", true],
          ["Live class link", cfg.classLink || "Not set yet — homepage shows 'coming soon'", !!cfg.classLink],
          ["YouTube channel", cfg.youtubeChannel || "Not set yet — falls back to youtube.com", !!cfg.youtubeChannel],
          ["Published Shorts", shortsWithId + " of " + (cfg.shorts || []).length + " have YouTube IDs", shortsWithId > 0],
        ];
        cDiag.innerHTML = "";
        rows.forEach(function (r) {
          var div = document.createElement("div");
          div.className = "diag-row";
          var dt = document.createElement("dt"); dt.textContent = r[0];
          var dd = document.createElement("dd");
          var badge = document.createElement("span");
          badge.className = "tag " + (r[2] ? "done" : "level");
          badge.textContent = r[2] ? "Ready" : "Needs setup";
          var txt = document.createElement("span"); txt.textContent = r[1];
          dd.appendChild(badge); dd.appendChild(txt);
          div.appendChild(dt); div.appendChild(dd);
          cDiag.appendChild(div);
        });
      }
      var bDiag = $("content-diag");
      if (bDiag) {
        var mQ = QUESTIONS.filter(function (q) { return q.section === "math"; }).length;
        var rwQ = QUESTIONS.filter(function (q) { return q.section === "rw"; }).length;
        var hardQ = QUESTIONS.filter(function (q) { return q.level === "Hard"; }).length;
        var coreV = VOCAB.filter(function (v) { return v.level === "Core"; }).length;
        var chalV = VOCAB.filter(function (v) { return v.level === "Challenge"; }).length;
        var cats = {};
        VOCAB.forEach(function (v) { cats[v.category] = (cats[v.category] || 0) + 1; });
        var catSummary = Object.keys(cats).map(function (k) { return k + " (" + cats[k] + ")"; }).join(" · ");
        bDiag.innerHTML = "";
        [
          ["Practice question bank", QUESTIONS.length + " total (" + mQ + " Math · " + rwQ + " R&W · " + hardQ + " Hard)"],
          ["Vocabulary studio bank", VOCAB.length + " total (" + coreV + " Core · " + chalV + " Challenge)"],
          ["Vocab topic coverage", catSummary || "None"],
          ["Database engine", "Cloudflare D1 (auto-provisioned up_* tables)"],
        ].forEach(function (r) {
          var div = document.createElement("div");
          div.className = "diag-row";
          var dt = document.createElement("dt"); dt.textContent = r[0];
          var dd = document.createElement("dd"); dd.textContent = r[1];
          div.appendChild(dt); div.appendChild(dd);
          bDiag.appendChild(div);
        });
      }
    }

    var load = function () {
      api("/api/admin/stats").then(function (d) {
        var t = d.totals;
        allUsers = d.users || [];

        $("admin-updated").textContent = "Updated " + new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" });
        $("admin-sub").textContent = t.users + " student" + (t.users === 1 ? "" : "s") +
          " (" + t.active_7d + " active this week) · " +
          t.answers + " practice answers · " +
          t.vocab_mastered + " vocab words mastered · " +
          t.logged_in + " online now";

        // 6 KPI cards
        $("t-users").textContent = t.users;
        $("t-users-meta").textContent = "+" + t.new_this_week + " this week · " + t.active_7d + " active (7d)";

        $("t-answers").textContent = t.answers;
        $("t-answers-meta").textContent = t.answers ? (t.accuracy_pct + "% accuracy · " + t.correct + " correct") : "No answers saved yet";

        $("t-vocab").textContent = t.vocab_mastered;
        $("t-vocab-meta").textContent = t.vocab_learning + " reviewing · " + t.vocab_reviews + " reviews (" + t.vocab_users + " students)";

        $("t-asks").textContent = t.new_questions;
        $("t-asks-meta").textContent = t.done_questions + " answered · " + t.total_questions + " total sent in";

        $("t-reminders").textContent = t.reminders;
        $("t-reminders-meta").textContent = t.reminders ? "Ready for BCC class link" : "Waiting for first subscriber";

        $("t-goal").textContent = t.avg_target_score || "–";
        $("t-goal-meta").textContent = t.logged_in + " active session" + (t.logged_in === 1 ? "" : "s") + " · " + t.admins + " admin" + (t.admins === 1 ? "" : "s");

        // Tab badges
        var askB = $("ask-badge"); askB.hidden = !t.new_questions; askB.textContent = t.new_questions || "";
        var usrB = $("users-badge"); usrB.hidden = !t.users; usrB.textContent = t.users || "";
        var remB = $("rem-badge"); remB.hidden = !t.reminders; remB.textContent = t.reminders || "";

        // Section accuracy bars
        var mPct = t.math_answers ? Math.round((t.math_correct / t.math_answers) * 100) : 0;
        var rwPct = t.rw_answers ? Math.round((t.rw_correct / t.rw_answers) * 100) : 0;
        var vocTotal = t.vocab_mastered + t.vocab_learning;
        var vPct = vocTotal ? Math.round((t.vocab_mastered / vocTotal) * 100) : 0;

        $("adm-math-label").textContent = t.math_answers ? (mPct + "%") : "–";
        $("adm-math-bar").style.width = mPct + "%";
        $("adm-math-sub").textContent = t.math_answers ? (t.math_correct + " of " + t.math_answers + " correct") : "No Math answers yet";

        $("adm-rw-label").textContent = t.rw_answers ? (rwPct + "%") : "–";
        $("adm-rw-bar").style.width = rwPct + "%";
        $("adm-rw-sub").textContent = t.rw_answers ? (t.rw_correct + " of " + t.rw_answers + " correct") : "No R&W answers yet";

        $("adm-voc-label").textContent = vocTotal ? (vPct + "%") : "–";
        $("adm-voc-bar").style.width = vPct + "%";
        $("adm-voc-sub").textContent = vocTotal ? (t.vocab_mastered + " mastered · " + t.vocab_learning + " still learning") : "No vocab tracked yet";

        renderActivityChart(d.daily_activity);
        renderHardQuestions(d.question_stats);
        renderHardVocab(d.vocab_stats);
        renderFeed(d.recent_activity);
        renderUsers();
        renderDiagnostics();
      }).catch(function (x) {
        if (x.status === 401) location.replace("/login?next=/admin");
        else { $("admin-sub").textContent = x.message; $("user-rows").innerHTML = ""; }
      });
    };

    var loadInbox = function () {
      api("/api/admin/inbox").then(function (d) {
        allAsks = d.asks || [];
        allReminders = d.reminders || [];
        renderAsks();
        renderReminders();
      }).catch(function () {});
    };

    load();
    loadInbox();

    if ($("admin-refresh")) $("admin-refresh").addEventListener("click", function () { load(); loadInbox(); });

    // Tabs
    document.querySelectorAll("[data-view]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-view");
        document.querySelectorAll("[data-view]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        document.querySelectorAll("[data-pane]").forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== v; });
      });
    });

    // Filters & search wiring
    document.querySelectorAll("[data-user-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        userFilter = b.getAttribute("data-user-filter");
        document.querySelectorAll("[data-user-filter]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        renderUsers();
      });
    });
    if ($("user-search")) $("user-search").addEventListener("input", function () { userSearch = this.value; renderUsers(); });
    if ($("user-sort")) $("user-sort").addEventListener("change", function () { userSort = this.value; renderUsers(); });

    document.querySelectorAll("[data-ask-status]").forEach(function (b) {
      b.addEventListener("click", function () {
        askStatus = b.getAttribute("data-ask-status");
        document.querySelectorAll("[data-ask-status]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        renderAsks();
      });
    });
    document.querySelectorAll("[data-ask-sec]").forEach(function (b) {
      b.addEventListener("click", function () {
        askSec = b.getAttribute("data-ask-sec");
        document.querySelectorAll("[data-ask-sec]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        renderAsks();
      });
    });
    if ($("ask-search")) $("ask-search").addEventListener("input", function () { askSearch = this.value; renderAsks(); });
    if ($("rem-search")) $("rem-search").addEventListener("input", function () { remSearch = this.value; renderReminders(); });

    // Exports & copy
    if ($("copy-emails")) $("copy-emails").addEventListener("click", function () {
      var b = this, text = allReminders.map(function (r) { return r.email; }).join(", ");
      if (!text) { b.textContent = "No emails yet"; return; }
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () {
        b.textContent = "Copied " + allReminders.length + " email" + (allReminders.length === 1 ? "" : "s");
      }).catch(function () { prompt("Copy these emails:", text); });
      setTimeout(function () { b.textContent = "Copy all emails (BCC)"; }, 2500);
    });

    if ($("export-users-csv")) $("export-users-csv").addEventListener("click", function () {
      if (!allUsers.length) return;
      downloadCsv(
        "upscore-students.csv",
        ["ID", "Name", "Email", "Role", "Goal Score", "Answered", "Correct", "Math Answered", "R&W Answered", "Vocab Mastered", "Joined", "Last Active"],
        allUsers.map(function (u) {
          return [u.id, u.name, u.email, u.role, u.target_score || "", u.answered, u.correct, u.math_answered, u.rw_answered, u.vocab_mastered, u.created_at, u.last_active_at || ""];
        })
      );
    });

    if ($("export-rem-csv")) $("export-rem-csv").addEventListener("click", function () {
      if (!allReminders.length) return;
      downloadCsv(
        "upscore-reminders.csv",
        ["Email", "Name", "Joined"],
        allReminders.map(function (r) { return [r.email, r.name || "", r.created_at]; })
      );
    });
  }
})();
