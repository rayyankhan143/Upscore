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
    return n && /^\/[a-z0-9\-\/.#]*$/i.test(n) ? n : "/account.html";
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
      if (!d || !d.user) { location.replace("/login.html?next=" + encodeURIComponent(location.pathname)); return; }
      cb(d);
    });
  }

  // ---------- Account ----------
  if ($("hello")) {
    requireUser(function (d) {
      var u = d.user, s = d.stats || { answered: 0, correct: 0, math: { answered: 0, correct: 0 }, rw: { answered: 0, correct: 0 } };
      var first = String(u.name).split(" ")[0];
      $("hello").textContent = "Hi, " + first;
      var dot = document.createElement("em"); dot.textContent = "."; $("hello").appendChild(dot);
      $("hello-sub").textContent = s.answered
        ? "You've answered " + s.answered + " question" + (s.answered === 1 ? "" : "s") + ". Keep it up."
        : "Answer your first practice question to start tracking progress.";
      var acc = s.answered ? Math.round((s.correct / s.answered) * 100) : 0;
      $("acc").textContent = acc;
      $("answered").textContent = s.answered;
      $("target-score").textContent = u.target_score || "–";
      setTimeout(function () { $("acc-ring").style.strokeDashoffset = 528 - (528 * acc) / 100; }, 150);
      ["math", "rw"].forEach(function (k) {
        var x = s[k] || { answered: 0, correct: 0 };
        $(k + "-label").textContent = x.correct + " / " + x.answered + " correct";
        setTimeout(function () { $(k + "-bar").style.width = (x.answered ? (x.correct / x.answered) * 100 : 0) + "%"; }, 200);
      });
      $("d-name").textContent = u.name;
      $("d-email").textContent = u.email;
      $("d-since").textContent = niceDate(u.created_at);
      if (u.role === "admin") $("admin-link").hidden = false;
    });

    $("logout").addEventListener("click", function () {
      api("/api/logout", {}).finally(function () { location.href = "/"; });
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
        $("t-active").textContent = t.logged_in;
        $("t-answers").textContent = t.answers;
        $("admin-sub").textContent = t.users + " account" + (t.users === 1 ? "" : "s") + " · " +
          (t.answers ? Math.round((t.correct / t.answers) * 100) + "% of saved answers correct" : "no practice answers yet");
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
        if (x.status === 401) location.replace("/login.html?next=/admin.html");
        else { $("admin-sub").textContent = x.message; $("user-rows").innerHTML = ""; }
      });
    };
    load();
  }
})();
