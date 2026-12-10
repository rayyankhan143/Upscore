// Fills the homepage with the settings from config.js. You shouldn't need to edit this file.
(function () {
  var c = window.UPSCORE || {};

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el && value) el.textContent = value;
  }

  setText("class-day", c.classDay);
  setText("class-time", c.classTime);
  setText("class-length", c.classLength);
  document.querySelectorAll("[data-class-day]").forEach(function (el) {
    if (c.classDay) el.textContent = c.classDay;
  });

  // Class join button
  var join = document.getElementById("class-join");
  var joinNote = document.getElementById("class-join-note");
  if (join) {
    if (c.classLink) {
      join.href = c.classLink;
      join.target = "_blank";
      join.rel = "noopener";
      if (joinNote) joinNote.hidden = true;
    } else {
      join.href = "#class";
      join.textContent = "Class link coming soon";
      join.classList.remove("magnetic");
      join.setAttribute("aria-disabled", "true");
    }
  }

  // Reminder button
  var remind = document.getElementById("class-remind");
  if (remind) {
    if (c.reminderFormLink) {
      remind.href = c.reminderFormLink;
      remind.target = "_blank";
      remind.rel = "noopener";
    } else if (c.youtubeChannel) {
      remind.href = c.youtubeChannel + "?sub_confirmation=1";
      remind.textContent = "Subscribe for reminders";
      remind.target = "_blank";
      remind.rel = "noopener";
    } else {
      remind.hidden = true;
    }
  }

  // YouTube links
  var yt = c.youtubeChannel ? c.youtubeChannel + "?sub_confirmation=1" : "https://www.youtube.com/";
  document.querySelectorAll("[data-yt]").forEach(function (a) {
    a.href = yt;
    a.target = "_blank";
    a.rel = "noopener";
  });

  // Shorts grid
  var grid = document.getElementById("shorts");
  if (grid && Array.isArray(c.shorts)) {
    grid.innerHTML = "";
    c.shorts.slice(0, 4).forEach(function (s) {
      var card;
      if (s.id) {
        card = document.createElement("div");
        card.className = "short";
        var frame = document.createElement("iframe");
        frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(s.id);
        frame.title = s.title || "Upscore YouTube Short";
        frame.loading = "lazy";
        frame.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture";
        frame.allowFullscreen = true;
        card.appendChild(frame);
      } else {
        card = document.createElement("a");
        card.className = "short";
        card.href = yt;
        card.target = "_blank";
        card.rel = "noopener";
        card.innerHTML = '<span class="notch" aria-hidden="true"></span><span class="play" aria-hidden="true">▶</span>';
        var t = document.createElement("span");
        t.className = "short-title";
        t.textContent = s.title || "New Short";
        var soon = document.createElement("span");
        soon.className = "soon";
        soon.textContent = "Coming soon";
        card.appendChild(t);
        card.appendChild(soon);
      }
      grid.appendChild(card);
    });
  }

  // "Try one now" question on the homepage (first question in questions.js)
  var tryBox = document.getElementById("try-question");
  var qs = window.UPSCORE_QUESTIONS || [];
  if (tryBox && qs.length && window.UpscoreQuestion) {
    tryBox.appendChild(window.UpscoreQuestion(qs[0], "Sample"));
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
