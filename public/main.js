// Fills the homepage with the settings from config.js and runs its interactive parts
// (countdown, calendar, quiz, "send a question", reminders). You shouldn't need to edit this file.
(function () {
  var c = window.UPSCORE || {};
  var U = window.Upscore || {};
  var $ = function (id) { return document.getElementById(id); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setText(id, value) {
    var el = $(id);
    if (el && value) el.textContent = value;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  setText("class-day", c.classDay);
  setText("class-time", c.classTime);
  setText("class-length", c.classLength);
  document.querySelectorAll("[data-class-day]").forEach(function (el) {
    if (c.classDay) el.textContent = c.classDay;
  });

  // ---------- Class join button ----------
  var join = $("class-join");
  var joinNote = $("class-join-note");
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

  // ---------- Reminders: a Google Form if one is set, otherwise Upscore's own email list ----------
  var remind = $("class-remind");
  var remindForm = $("remind-form");
  if (c.reminderFormLink && remind) {
    remind.href = c.reminderFormLink;
    remind.target = "_blank";
    remind.rel = "noopener";
    remind.hidden = false;
    if (remindForm) remindForm.hidden = true;
  }
  if (remindForm && !remindForm.hidden) {
    remindForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = $("remind-email"), msg = $("remind-msg"), btn = remindForm.querySelector("[type=submit]");
      var email = input.value.trim();
      msg.className = "remind-msg";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msg.textContent = "Please enter a valid email address.";
        msg.classList.add("bad");
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }
      input.removeAttribute("aria-invalid");
      btn.classList.add("loading"); btn.disabled = true;
      U.api("/api/remind", { email: email, website: remindForm.website.value })
        .then(function () {
          remindForm.classList.add("sent");
          msg.textContent = "You're on the list. We'll send the class link before each class.";
          msg.classList.add("good");
          input.value = "";
        })
        .catch(function (x) { msg.textContent = x.message; msg.classList.add("bad"); })
        .finally(function () { btn.classList.remove("loading"); btn.disabled = false; });
    });
  }

  // ---------- YouTube links ----------
  var yt = c.youtubeChannel ? c.youtubeChannel + "?sub_confirmation=1" : "https://www.youtube.com/";
  document.querySelectorAll("[data-yt]").forEach(function (a) {
    a.href = yt;
    a.target = "_blank";
    a.rel = "noopener";
  });

  // ---------- Next class: countdown, hero pill, calendar ----------
  var next = U.nextClass ? U.nextClass() : null;
  if (next) {
    var tzNote = next.timeZone ? " (your time)" : "";
    setText("class-next", U.localWhen(next.start).replace(" · ", ", ") + tzNote);
    if (next.timeZone) {
      setText("class-time", (c.classTime || "") + " · " + next.start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) + " your time");
    }
    var cd = $("countdown"), cdLabel = $("cd-label");
    var boxes = {};
    if (cd) {
      cd.hidden = false;
      cd.querySelectorAll("[data-cd]").forEach(function (b) { boxes[b.getAttribute("data-cd")] = b; });
    }
    var pillText = $("hero-pill-text"), mobileText = $("mobile-cta-text"), finalNext = $("final-next");
    var tick = function () {
      var now = Date.now();
      if (now >= next.end.getTime()) next = U.nextClass() || next;
      var live = now >= next.start.getTime() && now < next.end.getTime();
      var ms = Math.max(0, next.start.getTime() - now);
      if (cd) {
        cd.classList.toggle("is-live", live);
        if (cdLabel) cdLabel.textContent = live ? "The class is live right now" : "Next class starts in";
        var s = Math.floor(ms / 1000);
        var vals = { d: Math.floor(s / 86400), h: pad(Math.floor((s % 86400) / 3600)), m: pad(Math.floor((s % 3600) / 60)), s: pad(s % 60) };
        Object.keys(boxes).forEach(function (k) {
          var v = String(vals[k]);
          if (boxes[k].textContent !== v) {
            boxes[k].textContent = v;
            if (!reduced) { boxes[k].classList.remove("flip"); void boxes[k].offsetWidth; boxes[k].classList.add("flip"); }
          }
        });
      }
      var short = live ? "Live now · join the free class" : "Free live class in " + U.untilText(ms);
      if (pillText) pillText.textContent = short;
      if (mobileText) mobileText.textContent = live ? "Class is live now" : "Next class in " + U.untilText(ms);
      if (finalNext) {
        finalNext.hidden = false;
        finalNext.lastElementChild.textContent = live ? "The free class is live right now" : "Next free class: " + U.localWhen(next.start);
      }
    };
    tick();
    setInterval(tick, 1000);

    var cal = U.calendar && U.calendar();
    var menu = $("cal-menu"), calBtn = $("cal-btn"), pop = $("cal-pop");
    if (cal && menu) {
      menu.hidden = false;
      $("cal-google").href = cal.google;
      var icsLink = $("cal-ics");
      icsLink.href = cal.ics;
      icsLink.addEventListener("click", function () {
        // A file link works best on phones; fall back to the data link if this fails.
        try {
          var raw = decodeURIComponent(cal.ics.split(",").slice(1).join(","));
          icsLink.href = URL.createObjectURL(new Blob([raw], { type: "text/calendar" }));
        } catch (e) {}
      });
      var setOpen = function (open) {
        pop.hidden = !open;
        calBtn.setAttribute("aria-expanded", String(open));
      };
      calBtn.addEventListener("click", function (e) { e.stopPropagation(); setOpen(pop.hidden); });
      document.addEventListener("click", function (e) { if (!menu.contains(e.target)) setOpen(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
      pop.addEventListener("click", function () { setTimeout(function () { setOpen(false); }, 50); });
    }
  }

  // ---------- Mobile "Join" bar: shows after the hero, hides near the class section and footer ----------
  var mcta = $("mobile-cta");
  var hero = document.querySelector(".hero");
  if (mcta && hero && "IntersectionObserver" in window) {
    var heroVisible = true, endVisible = false;
    var update = function () {
      var on = !heroVisible && !endVisible;
      mcta.classList.toggle("on", on);
      mcta.setAttribute("aria-hidden", String(!on));
      mcta.tabIndex = on ? 0 : -1;
    };
    new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; update(); }).observe(hero);
    var ends = [$("class"), $("quiz"), $("ask-form"), document.querySelector(".final-cta"), document.querySelector(".site-footer")].filter(Boolean);
    var seen = new Set();
    var endIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); });
      endVisible = seen.size > 0;
      update();
    });
    ends.forEach(function (el) { endIo.observe(el); });
  }

  // ---------- Hero spotlight follows the cursor ----------
  if (hero && !reduced) {
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty("--hx", e.clientX - r.left + "px");
      hero.style.setProperty("--hy", e.clientY - r.top + "px");
    });
  }

  // ---------- The SAT, decoded: Reading & Writing / Math tabs ----------
  var tabs = [].slice.call(document.querySelectorAll(".sat-tabs [role=tab]"));
  var ink = document.querySelector(".tab-ink");
  function placeInk(tab) {
    if (!ink || !tab) return;
    ink.style.width = tab.offsetWidth + "px";
    ink.style.transform = "translateX(" + tab.offsetLeft + "px)";
  }
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = $(t.getAttribute("aria-controls"));
      panel.hidden = !on;
      if (on) {
        panel.classList.remove("swap");
        void panel.offsetWidth;
        panel.classList.add("swap", "is-in");
      }
    });
    placeInk(tab);
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        selectTab(tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length], true);
      }
    });
  });
  if (tabs.length) {
    placeInk(tabs[0]);
    window.addEventListener("resize", function () { placeInk(document.querySelector('.sat-tabs [aria-selected="true"]')); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeInk(document.querySelector('.sat-tabs [aria-selected="true"]')); });
  }

  // ---------- Shorts grid ----------
  var grid = $("shorts");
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

  // ---------- Send a question for the live class ----------
  var ask = $("ask-form");
  if (ask) {
    var q = $("ask-q"), count = $("ask-count"), err = $("ask-error");
    q.addEventListener("input", function () {
      count.textContent = q.value.length + " / 2000";
      q.style.height = "auto";
      q.style.height = Math.min(q.scrollHeight + 2, 420) + "px";
    });
    ask.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = q.value.trim(), btn = ask.querySelector("[type=submit]");
      if (text.length < 10) {
        err.textContent = "Tell us a little more about the question (at least 10 characters).";
        err.classList.remove("show"); void err.offsetWidth; err.classList.add("show");
        q.focus();
        return;
      }
      err.classList.remove("show");
      btn.classList.add("loading"); btn.disabled = true;
      var section = (ask.querySelector("input[name=section]:checked") || {}).value || "";
      U.api("/api/ask", { question: text, name: $("ask-name").value.trim(), section: section, website: ask.website.value })
        .then(function () {
          ask.classList.add("sent");
          $("ask-done").hidden = false;
          q.value = ""; count.textContent = "0 / 2000"; q.style.height = "";
        })
        .catch(function (x) {
          err.textContent = x.message;
          err.classList.remove("show"); void err.offsetWidth; err.classList.add("show");
        })
        .finally(function () { btn.classList.remove("loading"); btn.disabled = false; });
    });
    $("ask-again").addEventListener("click", function () {
      ask.classList.remove("sent");
      $("ask-done").hidden = true;
      q.focus();
    });
  }

  // ---------- Five-question quick check ----------
  var quiz = $("quiz");
  var all = window.UPSCORE_QUESTIONS || [];
  if (quiz && all.length && window.UpscoreQuestion) {
    // Pick up to 5: alternate Math and Reading & Writing, starting from the top of questions.js
    var math = all.filter(function (x) { return x.section === "math"; });
    var rw = all.filter(function (x) { return x.section !== "math"; });
    var set = [];
    for (var i = 0; set.length < Math.min(5, all.length); i++) {
      if (math[i]) set.push(math[i]);
      if (set.length < 5 && rw[i]) set.push(rw[i]);
      if (!math[i] && !rw[i]) break;
    }
    var idx = 0, results = [], startedAt = 0, timerId = null;

    var el = function (tag, cls, text) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    };
    var head = el("div", "quiz-head");
    var counter = el("span", "quiz-count");
    var timer = el("span", "quiz-timer", "0:00");
    timer.setAttribute("aria-hidden", "true");
    var segs = el("div", "quiz-segs");
    set.forEach(function () { segs.appendChild(el("i")); });
    head.appendChild(counter); head.appendChild(segs); head.appendChild(timer);
    var stage = el("div", "quiz-stage");
    var foot = el("div", "quiz-foot");
    var nextBtn = el("button", "btn btn-lime", "");
    nextBtn.type = "button";
    foot.appendChild(nextBtn);
    foot.hidden = true;
    quiz.innerHTML = "";
    quiz.appendChild(head); quiz.appendChild(stage); quiz.appendChild(foot);

    var fmtTime = function (ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ":" + pad(s % 60); };
    var startTimer = function () {
      if (timerId) return;
      startedAt = Date.now();
      timerId = setInterval(function () { timer.textContent = fmtTime(Date.now() - startedAt); }, 500);
    };

    var showQ = function () {
      var qn = set[idx];
      counter.textContent = "Question " + (idx + 1) + " of " + set.length;
      [].forEach.call(segs.children, function (s, k) {
        s.className = k < idx ? (results[k] ? "ok" : "no") : k === idx ? "now" : "";
      });
      var card = window.UpscoreQuestion(qn, null, function (ok) {
        results[idx] = ok;
        segs.children[idx].className = ok ? "ok" : "no";
        U.recordAnswer && U.recordAnswer(qn, ok);
        nextBtn.innerHTML = "";
        nextBtn.appendChild(document.createTextNode(idx + 1 < set.length ? "Next question " : "See my results "));
        nextBtn.appendChild(el("span", "arrow", "→"));
        foot.hidden = false;
        setTimeout(function () { nextBtn.focus({ preventScroll: true }); }, 60);
      });
      card.classList.add("quiz-card");
      stage.innerHTML = "";
      stage.appendChild(card);
      foot.hidden = true;
    };

    var showResults = function () {
      clearInterval(timerId);
      var took = Date.now() - startedAt;
      var right = results.filter(Boolean).length;
      var bySec = { math: [0, 0], rw: [0, 0] };
      set.forEach(function (qn, k) {
        var b = bySec[qn.section === "math" ? "math" : "rw"];
        b[1]++; if (results[k]) b[0]++;
      });
      counter.textContent = "Your results";
      [].forEach.call(segs.children, function (s, k) { s.className = results[k] ? "ok" : "no"; });
      foot.hidden = true;
      var box = el("div", "quiz-result");
      var ring = el("div", "qr-ring");
      ring.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="t"/><circle cx="60" cy="60" r="52" class="f"/></svg>';
      var num = el("b", null, right + "/" + set.length);
      ring.appendChild(num);
      box.appendChild(ring);
      var title = right === set.length ? "Perfect score. Seriously impressive."
        : right >= set.length - 1 ? "So close to perfect. Great work."
        : right >= Math.ceil(set.length / 2) ? "Solid start. The explanations are your next points."
        : "Good first try. Every explanation you read is a point on test day.";
      box.appendChild(el("h3", null, title));
      box.appendChild(el("p", "qr-sub", "Finished in " + fmtTime(took) + ". The real test gives you about 71 to 95 seconds per question."));
      var rows = el("div", "qr-rows");
      [["math", "Math"], ["rw", "Reading & Writing"]].forEach(function (s) {
        var b = bySec[s[0]];
        if (!b[1]) return;
        var row = el("div", "qr-row");
        row.appendChild(el("span", null, s[1]));
        var bar = el("i"); var fill = el("b"); bar.appendChild(fill); row.appendChild(bar);
        row.appendChild(el("span", "qr-n", b[0] + "/" + b[1]));
        rows.appendChild(row);
        setTimeout(function () { fill.style.width = (b[0] / b[1]) * 100 + "%"; }, 80);
      });
      box.appendChild(rows);
      var btns = el("div", "btn-row");
      var acct = el("a", "btn btn-lime", "Save my results, free ");
      acct.href = "/signup.html?next=/dashboard";
      acct.appendChild(el("span", "arrow", "→"));
      var more = el("a", "btn btn-ghost", "Keep practicing");
      more.href = "/practice.html";
      var again = el("button", "btn btn-ghost", "Try again");
      again.type = "button";
      again.addEventListener("click", function () {
        idx = 0; results = []; clearInterval(timerId); timerId = null; timer.textContent = "0:00"; showQ(); startTimer();
      });
      btns.appendChild(acct); btns.appendChild(more); btns.appendChild(again);
      box.appendChild(btns);
      box.appendChild(el("p", "qr-note", "Create an account and these 5 answers are saved to it automatically."));
      U.me && U.me.then(function (d) {
        if (d && d.user) {
          acct.firstChild.textContent = "Saved. See my progress ";
          acct.href = "/dashboard";
          box.lastChild.textContent = "These answers are saved to your account.";
        }
      });
      stage.innerHTML = "";
      stage.appendChild(box);
      setTimeout(function () {
        ring.querySelector(".f").style.strokeDashoffset = 326.7 - (326.7 * right) / set.length;
      }, 60);
      if (right >= set.length - 1 && U.confetti) U.confetti(quiz);
    };

    nextBtn.addEventListener("click", function () {
      idx++;
      if (idx < set.length) { showQ(); stage.querySelector(".choice").focus({ preventScroll: true }); }
      else showResults();
    });

    // Answer with the A–D keys while the quiz is on screen
    var quizOnScreen = function () {
      var r = quiz.getBoundingClientRect(), vh = window.innerHeight;
      return r.top < vh * 0.7 && r.bottom > vh * 0.3;
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting && idx === 0 && !results.length) startTimer();
      }, { threshold: 0.4 }).observe(quiz);
    }
    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey || !quizOnScreen()) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return;
      var k = e.key.toUpperCase();
      var n = ["A", "B", "C", "D"].indexOf(k);
      if (n < 0 && k >= "1" && k <= "4") n = parseInt(k, 10) - 1;
      var choices = stage.querySelectorAll(".choice");
      if (n >= 0 && choices[n] && !choices[n].disabled) { e.preventDefault(); choices[n].click(); }
      else if (e.key === "Enter" && !foot.hidden && document.activeElement !== nextBtn) { e.preventDefault(); nextBtn.click(); }
    });
    quiz.addEventListener("click", function (e) { if (e.target.closest(".choice")) startTimer(); }, true);

    showQ();
  }

  // ---- Homepage Vocab Spotlight card
  var spotCard = $("spot-card");
  var VOCAB = window.UPSCORE_VOCAB || [];
  if (spotCard && VOCAB.length) {
    var today = new Date();
    var spotIdx = (today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate()) % VOCAB.length;
    var spotFlipped = false;

    function paintSpot(i) {
      spotIdx = ((i % VOCAB.length) + VOCAB.length) % VOCAB.length;
      spotFlipped = false;
      spotCard.classList.remove("is-flipped");
      spotCard.setAttribute("aria-pressed", "false");
      var w = VOCAB[spotIdx];
      setText("spot-cat", w.category);
      setText("spot-word", w.word);
      setText("spot-pos", w.pos);
      setText("spot-phonetic", w.phonetic);
      setText("spot-example", "“" + w.example + "”");
      setText("spot-back-word", w.word + " (" + w.pos + ")");
      setText("spot-def", w.definition);
      setText("spot-tip", w.satTip);
      var syns = $("spot-syns");
      if (syns) {
        syns.innerHTML = "";
        (w.synonyms || []).forEach(function (s) {
          var sp = document.createElement("span");
          sp.className = "v-chip syn";
          sp.textContent = s;
          syns.appendChild(sp);
        });
      }
      var pills = $("spot-words");
      if (pills) {
        pills.querySelectorAll("button").forEach(function (b) {
          b.setAttribute("aria-pressed", String(parseInt(b.getAttribute("data-vi"), 10) === spotIdx));
        });
      }
    }

    var pillWrap = $("spot-words");
    if (pillWrap) {
      pillWrap.innerHTML = "";
      for (var k = 0; k < 5 && k < VOCAB.length; k++) {
        (function (vi) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "chip";
          b.setAttribute("data-vi", String(vi));
          b.textContent = VOCAB[vi].word;
          b.addEventListener("click", function () { paintSpot(vi); });
          pillWrap.appendChild(b);
        })((spotIdx + k) % VOCAB.length);
      }
    }

    function toggleSpot() {
      spotFlipped = !spotFlipped;
      spotCard.classList.toggle("is-flipped", spotFlipped);
      spotCard.setAttribute("aria-pressed", String(spotFlipped));
    }
    spotCard.addEventListener("click", toggleSpot);
    spotCard.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleSpot(); }
    });
    if ($("spot-next")) {
      $("spot-next").addEventListener("click", function () { paintSpot(spotIdx + 1); });
    }
    paintSpot(spotIdx);
  }

  var year = $("year");
  if (year) year.textContent = new Date().getFullYear();
})();
