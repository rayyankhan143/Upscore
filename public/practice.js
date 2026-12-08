// Builds the practice page from questions.js. You shouldn't need to edit this file.
(function () {
  var all = window.UPSCORE_QUESTIONS || [];
  var list = document.getElementById("questions");
  var scoreEl = document.getElementById("score");
  var bar = document.getElementById("progress");
  var answered = {};
  var filter = "all";

  function visibleCount() {
    return all.filter(function (q) { return filter === "all" || q.section === filter; }).length;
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
      if (filter !== "all" && q.section !== filter) return;
      n++;
      var card = window.UpscoreQuestion(q, "Q" + n, function (ok) {
        answered[i] = ok;
        updateScore();
      });
      card.id = "q" + (i + 1);
      card.style.animationDelay = Math.min(n * 0.05, 0.4) + "s";
      list.appendChild(card);
    });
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
