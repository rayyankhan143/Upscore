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
    var load = function () {
      api("/api/admin/stats").then(function (d) {
        var t = d.totals;
        $("t-users").textContent = t.users;
        $("t-new").textContent = t.new_this_week;
        $("t-asks").textContent = t.new_questions != null ? t.new_questions : "–";
        $("t-reminders").textContent = t.reminders != null ? t.reminders : "–";
        var badge = $("ask-badge");
        badge.hidden = !t.new_questions; badge.textContent = t.new_questions || "";
        $("admin-sub").textContent = t.users + " account" + (t.users === 1 ? "" : "s") + " · " +
          t.answers + " answer" + (t.answers === 1 ? "" : "s") + " saved · " + t.logged_in + " logged in now" +
          (t.answers ? " · " + Math.round((t.correct / t.answers) * 100) + "% correct" : "");
        var body = $("user-rows");
        body.innerHTML = "";
        d.users.forEach(function (u) {
          var tr = document.createElement("tr");
          function td(text, cls) { var c = document.createElement("td"); c.textContent = text; if (cls) c.className = cls; tr.appendChild(c); return c; }
          td(u.name); td(u.email);
          var r = td(""); var pill = document.createElement("span"); pill.className = "role " + u.role; pill.textContent = u.role; r.appendChild(pill);
          td(u.target_score || "–"); td(u.answered, "num"); td(niceDate(u.created_at)); td(niceDate(u.last_login_at));
          var actions = td("");
          actions.style.whiteSpace = "nowrap";
          var b = document.createElement("button");
          b.className = "mini-btn"; b.type = "button";
          b.textContent = u.role === "admin" ? "Remove admin" : "Make admin";
          b.addEventListener("click", function () {
            api("/api/admin/role", { id: u.id, role: u.role === "admin" ? "user" : "admin" }).then(load).catch(function (x) { alert(x.message); });
          });
          var rp = document.createElement("button");
          rp.className = "mini-btn"; rp.type = "button"; rp.textContent = "Reset password"; rp.style.marginLeft = ".4rem";
          rp.addEventListener("click", function () {
            var np = prompt("New password for " + u.name + " (at least 8 characters):");
            if (!np) return;
            api("/api/admin/password", { id: u.id, password: np })
              .then(function () { alert("Password updated. Tell " + u.name + " their new password."); })
              .catch(function (x) { alert(x.message); });
          });
          actions.appendChild(b); actions.appendChild(rp);
          body.appendChild(tr);
        });
      }).catch(function (x) {
        if (x.status === 401) location.replace("/login?next=/admin");
        else { $("admin-sub").textContent = x.message; $("user-rows").innerHTML = ""; }
      });
    };
    load();

    // Tabs: questions sent in / reminder list / students
    document.querySelectorAll("[data-view]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-view");
        document.querySelectorAll("[data-view]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        document.querySelectorAll("[data-pane]").forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== v; });
      });
    });

    var emails = [];
    var loadInbox = function () {
      api("/api/admin/inbox").then(function (d) {
        var list = $("ask-list");
        list.innerHTML = "";
        if (!d.asks.length) list.innerHTML = '<p class="empty">No questions yet. They appear here when students use “Send it in” on the homepage.</p>';
        d.asks.forEach(function (a) {
          var item = document.createElement("article");
          item.className = "ask-item" + (a.status === "done" ? " done" : "");
          var meta = document.createElement("div"); meta.className = "ask-meta";
          var who = document.createElement("b"); who.textContent = a.name || "Anonymous";
          var sec = document.createElement("span"); sec.className = "tag " + (a.section === "math" ? "sec-math" : a.section === "rw" ? "sec-rw" : "");
          sec.textContent = a.section === "math" ? "Math" : a.section === "rw" ? "Reading & Writing" : "Not sure";
          var when = document.createElement("span"); when.textContent = niceDate(a.created_at);
          meta.appendChild(who); meta.appendChild(sec); meta.appendChild(when);
          var txt = document.createElement("p"); txt.className = "ask-text"; txt.textContent = a.question;
          var act = document.createElement("div"); act.className = "ask-actions";
          var done = document.createElement("button"); done.type = "button"; done.className = "mini-btn";
          done.textContent = a.status === "done" ? "Mark as new" : "✓ Mark done";
          done.addEventListener("click", function () { api("/api/admin/ask", { id: a.id, status: a.status === "done" ? "new" : "done" }).then(function () { loadInbox(); load(); }); });
          var del = document.createElement("button"); del.type = "button"; del.className = "mini-btn"; del.textContent = "Delete";
          del.addEventListener("click", function () {
            if (!confirm("Delete this question?")) return;
            api("/api/admin/ask", { id: a.id, status: "deleted" }).then(function () { loadInbox(); load(); });
          });
          act.appendChild(done); act.appendChild(del);
          item.appendChild(meta); item.appendChild(txt); item.appendChild(act);
          list.appendChild(item);
        });
        var rows = $("reminder-rows");
        rows.innerHTML = "";
        emails = d.reminders.map(function (r) { return r.email; });
        if (!d.reminders.length) rows.innerHTML = '<tr><td colspan="3" class="loading-block">Nobody yet. Students join from the live class section on the homepage.</td></tr>';
        d.reminders.forEach(function (r) {
          var tr = document.createElement("tr");
          [r.email, r.name || "–", niceDate(r.created_at)].forEach(function (v) { var td = document.createElement("td"); td.textContent = v; tr.appendChild(td); });
          rows.appendChild(tr);
        });
      }).catch(function () {});
    };
    loadInbox();
    $("copy-emails").addEventListener("click", function () {
      var b = this, text = emails.join(", ");
      if (!text) { b.textContent = "No emails yet"; return; }
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () {
        b.textContent = "Copied " + emails.length + " email" + (emails.length === 1 ? "" : "s");
      }).catch(function () { prompt("Copy these emails:", text); });
      setTimeout(function () { b.textContent = "Copy all emails"; }, 2500);
    });
  }
})();
