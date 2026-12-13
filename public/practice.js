// Builds the practice page from questions.js. You shouldn't need to edit this file.
(function () {
  var all = window.UPSCORE_QUESTIONS || [];
  var list = document.getElementById("questions");
  var scoreEl = document.getElementById("score");
  var bar = document.getElementById("progress");
  var answered = {};
  var filter = "all";
  var signedIn = false;
  var saved = {}; // answers saved in the student's account: key -> true/false

  // A stable id for each question, made from its text (so reordering questions.js is fine).
  var qKey = window.Upscore.qKey;

  function shows(q) {
    if (filter === "missed") return saved[qKey(q)] === false;
    if (filter === "new") return !(qKey(q) in saved);
    return filter === "all" || q.section === filter;
  }
  function visibleCount() {
    return all.filter(shows).length;
  }

  function updateScore() {
    var keys = Object.keys(answered);
    var right = keys.filter(function (k) { return answered[k]; }).length;
    scoreEl.textContent = keys.length ? right + " / " + keys.length + " correct" : "0 answered";
    var total = visibleCount();
    if (bar) bar.style.width = total ? (keys.length / total) * 100 + "%" : "0";
  }

  function render() {
    list.innerHTML = "";
    var n = 0;
    all.forEach(function (q, i) {
      if (!shows(q)) return;
      n++;
      var key = qKey(q);
      var card = window.UpscoreQuestion(q, "Q" + n, function (ok) {
        answered[i] = ok;
        updateScore();
        if (signedIn) saved[key] = ok;
        // Saved to the account (or kept on this device until the student signs up).
        window.Upscore.recordAnswer(q, ok);
      });
      if (key in saved) {
        var tags = card.querySelector(".q-tags");
        var t = document.createElement("span");
        t.className = "tag " + (saved[key] ? "done" : "missed");
        t.textContent = saved[key] ? "✓ Got it before" : "Try again";
        tags.appendChild(t);
      }
      card.id = "q" + (i + 1);
      card.style.animationDelay = Math.min(n * 0.05, 0.4) + "s";
      list.appendChild(card);
    });
    if (!n) {
      var empty = document.createElement("div");
      empty.className = "q q-empty";
      empty.innerHTML = filter === "missed"
        ? "<h3>Nothing to retry.</h3><p>You haven't missed any questions yet. Nice.</p>"
        : "<h3>You've tried them all.</h3><p>New questions are added regularly. Try the ones you missed, or come to the live class.</p>";
      list.appendChild(empty);
    }
  }

  document.querySelectorAll("[data-filter]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      filter = chip.getAttribute("data-filter");
      document.querySelectorAll("[data-filter]").forEach(function (c) {
        c.setAttribute("aria-pressed", String(c === chip));
      });
      answered = {};
      updateScore();
      render();
    });
  });

  render();
  updateScore();

  // Signed in? Save answers to the account. Not signed in? Invite them to.
  var banner = document.getElementById("save-banner");
  if (window.Upscore && window.Upscore.me) {
    window.Upscore.me.then(function (data) {
      if (data && data.user) {
        signedIn = true;
        saved = (data.stats && data.stats.keys) || {};
        document.querySelectorAll("[data-signed-in-only]").forEach(function (c) { c.hidden = false; });
        render();
        if (banner) {
          banner.innerHTML = "";
          var p = document.createElement("p");
          p.innerHTML = "Signed in. Your answers are <b>saved to your account</b>.";
          var a = document.createElement("a");
          a.className = "btn btn-lime btn-sm";
          a.href = "/dashboard";
          a.textContent = "See my progress →";
          banner.appendChild(p);
          banner.appendChild(a);
          banner.hidden = false;
        }
      } else if (banner) {
        banner.hidden = false;
      }
    });
  }

  var c = window.UPSCORE || {};
  if (c.youtubeChannel) {
    document.querySelectorAll("[data-yt]").forEach(function (a) {
      a.href = c.youtubeChannel + "?sub_confirmation=1";
      a.target = "_blank";
      a.rel = "noopener";
    });
  }
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
