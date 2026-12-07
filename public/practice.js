// Builds the practice page from questions.js. You shouldn't need to edit this file.
(function () {
  var all = window.UPSCORE_QUESTIONS || [];
  var list = document.getElementById("questions");
  var scoreEl = document.getElementById("score");
  var letters = ["A", "B", "C", "D"];
  var answered = {};
  var filter = "all";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function updateScore() {
    var keys = Object.keys(answered);
    var right = keys.filter(function (k) { return answered[k]; }).length;
    scoreEl.textContent = keys.length ? "Score: " + right + " / " + keys.length : "";
  }

  function render() {
    list.innerHTML = "";
    var n = 0;
    all.forEach(function (q, i) {
      if (filter !== "all" && q.section !== filter) return;
      n++;
      var card = el("article", "q");
      card.id = "q" + (i + 1);
      var tags = el("div", "q-tags");
      tags.appendChild(el("span", "tag", "Q" + n + " · " + (q.section === "math" ? "Math" : "Reading & Writing")));
      if (q.topic) tags.appendChild(el("span", "tag", q.topic));
      if (q.level) tags.appendChild(el("span", "tag level", q.level));
      card.appendChild(tags);
      if (q.passage) card.appendChild(el("p", "q-passage", q.passage));
      card.appendChild(el("p", "q-prompt", q.prompt));

      var ul = el("ul", "choices");
      var buttons = [];
      var fb = el("div", "feedback");
      fb.hidden = true;
      fb.setAttribute("aria-live", "polite");

      q.choices.forEach(function (choice, c) {
        var li = el("li");
        var b = el("button", "choice");
        b.type = "button";
        b.appendChild(el("span", "letter", letters[c]));
        b.appendChild(el("span", null, choice));
        b.addEventListener("click", function () {
          var correctIdx = letters.indexOf(q.answer);
          var ok = c === correctIdx;
          answered[i] = ok;
          buttons.forEach(function (btn, k) {
            btn.disabled = true;
            if (k === correctIdx) btn.classList.add("correct");
          });
          if (!ok) b.classList.add("wrong");
          fb.innerHTML = "";
          fb.appendChild(el("strong", ok ? "good" : "bad", ok ? "Correct! ✅" : "Not quite. The answer is " + q.answer + "."));
          fb.appendChild(el("p", null, q.explanation));
          fb.hidden = false;
          updateScore();
        });
        buttons.push(b);
        li.appendChild(b);
        ul.appendChild(li);
      });

      card.appendChild(ul);
      card.appendChild(fb);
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

  var c = window.UPSCORE || {};
  if (c.youtubeChannel) {
    document.querySelectorAll("[data-yt]").forEach(function (a) {
      a.href = c.youtubeChannel + "?sub_confirmation=1";
    });
  }
})();
