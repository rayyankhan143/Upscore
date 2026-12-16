// Interactive Digital SAT Vocabulary Studio: Flashcards, Word Bank, and Context Quiz.
(function () {
  var ALL = window.UPSCORE_VOCAB || [];
  var $ = function (id) { return document.getElementById(id); };
  var letters = ["A", "B", "C", "D"];

  var mode = "cards"; // "cards" | "bank" | "quiz"
  var category = "all";
  var statusFilter = "all"; // "all" | "unmastered" | "mastered"
  var query = "";
  var deck = ALL.slice();
  var cardIdx = 0;
  var flipped = false;
  var mastery = {}; // word -> "mastered" | "learning"
  var signedIn = false;

  function readLocal() {
    try { return JSON.parse(localStorage.getItem("upscore-vocab-state") || "{}") || {}; }
    catch (e) { return {}; }
  }
  function writeLocal(v) {
    try { localStorage.setItem("upscore-vocab-state", JSON.stringify(v)); } catch (e) {}
  }

  // Hydrate immediately from localStorage so page feels instant
  mastery = readLocal();

  function setWordStatus(word, st) {
    var key = String(word).toLowerCase();
    if (st === "reset") delete mastery[key];
    else mastery[key] = st;
    writeLocal(mastery);
    updateSummary();
    if (window.Upscore && window.Upscore.recordVocab) {
      window.Upscore.recordVocab(key, st);
    }
  }

  function highlightWord(sentence, word) {
    var safe = String(sentence || "");
    var re = new RegExp("\\b(" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[a-z]*)\\b", "i");
    var frag = document.createDocumentFragment();
    var m = re.exec(safe);
    if (!m) { frag.appendChild(document.createTextNode(safe)); return frag; }
    frag.appendChild(document.createTextNode(safe.slice(0, m.index)));
    var mark = document.createElement("mark");
    mark.className = "vocab-hl";
    mark.textContent = m[1];
    frag.appendChild(mark);
    frag.appendChild(document.createTextNode(safe.slice(m.index + m[1].length)));
    return frag;
  }

  function filteredWords() {
    var q = query.trim().toLowerCase();
    return ALL.filter(function (item) {
      if (category !== "all" && item.category !== category && item.level !== category) return false;
      var st = mastery[item.word.toLowerCase()];
      if (statusFilter === "mastered" && st !== "mastered") return false;
      if (statusFilter === "unmastered" && st === "mastered") return false;
      if (q) {
        var hay = (item.word + " " + item.definition + " " + (item.synonyms || []).join(" ") + " " + item.category).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function updateSummary() {
    var total = ALL.length;
    var masteredCount = 0;
    var learningCount = 0;
    ALL.forEach(function (w) {
      var st = mastery[w.word.toLowerCase()];
      if (st === "mastered") masteredCount++;
      else if (st === "learning") learningCount++;
    });
    var pct = total ? Math.round((masteredCount / total) * 100) : 0;
    if ($("v-mastered")) $("v-mastered").textContent = masteredCount;
    if ($("v-learning")) $("v-learning").textContent = learningCount;
    if ($("v-total")) $("v-total").textContent = total;
    if ($("v-pct")) $("v-pct").textContent = pct + "%";
    if ($("v-progress")) $("v-progress").style.width = pct + "%";
  }

  // ---------- Mode switching ----------
  function setMode(next) {
    mode = next;
    document.querySelectorAll("[data-vmode]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-vmode") === next));
    });
    document.querySelectorAll("[data-vpane]").forEach(function (pane) {
      pane.hidden = pane.getAttribute("data-vpane") !== next;
    });
    if (next === "cards") renderCard();
    else if (next === "bank") renderBank();
    else if (next === "quiz") startQuiz();
  }

  document.querySelectorAll("[data-vmode]").forEach(function (btn) {
    btn.addEventListener("click", function () { setMode(btn.getAttribute("data-vmode")); });
  });

  // ---------- Filters ----------
  function rebuildDeck() {
    deck = filteredWords();
    cardIdx = 0;
    flipped = false;
    if (mode === "cards") renderCard();
    else if (mode === "bank") renderBank();
  }

  document.querySelectorAll("[data-vcat]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      category = chip.getAttribute("data-vcat");
      document.querySelectorAll("[data-vcat]").forEach(function (c) {
        c.setAttribute("aria-pressed", String(c === chip));
      });
      rebuildDeck();
    });
  });

  document.querySelectorAll("[data-vstatus]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      statusFilter = chip.getAttribute("data-vstatus");
      document.querySelectorAll("[data-vstatus]").forEach(function (c) {
        c.setAttribute("aria-pressed", String(c === chip));
      });
      rebuildDeck();
    });
  });

  var searchEl = $("v-search");
  if (searchEl) {
    searchEl.addEventListener("input", function () {
      query = searchEl.value;
      rebuildDeck();
    });
  }

  // ---------- 1. Flashcards ----------
  var fcEl = $("flashcard");
  function renderCard() {
    var empty = $("fc-empty");
    var stage = $("fc-stage");
    if (!deck.length) {
      stage.hidden = true;
      empty.hidden = false;
      return;
    }
    stage.hidden = false;
    empty.hidden = true;
    if (cardIdx >= deck.length) cardIdx = 0;
    if (cardIdx < 0) cardIdx = deck.length - 1;
    var w = deck[cardIdx];
    var st = mastery[w.word.toLowerCase()];

    fcEl.classList.toggle("is-flipped", flipped);
    fcEl.setAttribute("aria-pressed", String(flipped));

    $("fc-index").textContent = (cardIdx + 1) + " / " + deck.length;
    $("fc-cat").textContent = w.category;
    $("fc-level").textContent = w.level;
    $("fc-level").className = "tag " + (w.level === "Challenge" ? "level" : "sec-rw");

    var badge = $("fc-status-pill");
    if (st === "mastered") { badge.textContent = "Mastered"; badge.className = "tag done"; badge.hidden = false; }
    else if (st === "learning") { badge.textContent = "Still learning"; badge.className = "tag level"; badge.hidden = false; }
    else { badge.hidden = true; }

    $("fc-word").textContent = w.word;
    $("fc-pos").textContent = w.pos;
    $("fc-phonetic").textContent = w.phonetic;

    $("fc-back-word").textContent = w.word;
    $("fc-back-pos").textContent = w.pos + " · " + w.phonetic;
    $("fc-def").textContent = w.definition;

    var exEl = $("fc-example");
    exEl.innerHTML = "";
    exEl.appendChild(highlightWord(w.example, w.word));

    $("fc-tip").textContent = w.satTip;

    var syns = $("fc-syns");
    syns.innerHTML = "";
    (w.synonyms || []).forEach(function (s) {
      var sp = document.createElement("span");
      sp.className = "v-chip syn";
      sp.textContent = s;
      syns.appendChild(sp);
    });
    (w.antonyms || []).forEach(function (a) {
      var sp = document.createElement("span");
      sp.className = "v-chip ant";
      sp.textContent = "≠ " + a;
      syns.appendChild(sp);
    });

    $("fc-btn-learn").classList.toggle("active", st === "learning");
    $("fc-btn-master").classList.toggle("active", st === "mastered");
  }

  function flipCard() {
    if (!deck.length) return;
    flipped = !flipped;
    fcEl.classList.toggle("is-flipped", flipped);
    fcEl.setAttribute("aria-pressed", String(flipped));
  }

  function stepCard(dir) {
    if (!deck.length) return;
    cardIdx = (cardIdx + dir + deck.length) % deck.length;
    flipped = false;
    renderCard();
  }

  if (fcEl) {
    fcEl.addEventListener("click", flipCard);
    fcEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipCard(); }
    });
  }
  if ($("fc-prev")) $("fc-prev").addEventListener("click", function () { stepCard(-1); });
  if ($("fc-next")) $("fc-next").addEventListener("click", function () { stepCard(1); });
  if ($("fc-shuffle")) $("fc-shuffle").addEventListener("click", function () {
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    cardIdx = 0; flipped = false; renderCard();
  });
  if ($("fc-btn-learn")) $("fc-btn-learn").addEventListener("click", function () {
    if (!deck.length) return;
    setWordStatus(deck[cardIdx].word, "learning");
    stepCard(1);
  });
  if ($("fc-btn-master")) $("fc-btn-master").addEventListener("click", function () {
    if (!deck.length) return;
    setWordStatus(deck[cardIdx].word, "mastered");
    stepCard(1);
  });

  // Keyboard shortcuts in flashcard mode
  document.addEventListener("keydown", function (e) {
    if (mode !== "cards") return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.code === "Space") { e.preventDefault(); flipCard(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); stepCard(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); stepCard(-1); }
    else if (e.key === "1" && deck.length) { setWordStatus(deck[cardIdx].word, "learning"); stepCard(1); }
    else if (e.key === "2" && deck.length) { setWordStatus(deck[cardIdx].word, "mastered"); stepCard(1); }
  });

  // ---------- 2. Word Bank ----------
  function renderBank() {
    var grid = $("vb-grid");
    var countEl = $("vb-count");
    var items = filteredWords();
    if (countEl) countEl.textContent = items.length + " word" + (items.length === 1 ? "" : "s");
    grid.innerHTML = "";
    if (!items.length) {
      grid.innerHTML = '<div class="panel q-empty" style="grid-column:1/-1"><h3>No words match those filters</h3><p>Try clearing the search box or switching to All words.</p></div>';
      return;
    }
    items.forEach(function (w) {
      var key = w.word.toLowerCase();
      var st = mastery[key];
      var card = document.createElement("article");
      card.className = "vcard" + (st === "mastered" ? " is-mastered" : st === "learning" ? " is-learning" : "");

      var head = document.createElement("div");
      head.className = "vcard-head";
      var left = document.createElement("div");
      var h3 = document.createElement("h3");
      h3.textContent = w.word;
      var meta = document.createElement("div");
      meta.className = "vcard-meta";
      meta.textContent = w.pos + " · " + w.phonetic;
      left.appendChild(h3);
      left.appendChild(meta);

      var tags = document.createElement("div");
      tags.className = "vcard-tags";
      var cat = document.createElement("span");
      cat.className = "tag";
      cat.textContent = w.category;
      tags.appendChild(cat);
      if (w.level === "Challenge") {
        var lvl = document.createElement("span");
        lvl.className = "tag level";
        lvl.textContent = "Challenge";
        tags.appendChild(lvl);
      }
      head.appendChild(left);
      head.appendChild(tags);

      var def = document.createElement("p");
      def.className = "vcard-def";
      def.textContent = w.definition;

      var ex = document.createElement("p");
      ex.className = "vcard-ex";
      ex.appendChild(highlightWord(w.example, w.word));

      var tip = document.createElement("p");
      tip.className = "vcard-tip";
      var tipLabel = document.createElement("b");
      tipLabel.textContent = "SAT clue: ";
      tip.appendChild(tipLabel);
      tip.appendChild(document.createTextNode(w.satTip));

      var chips = document.createElement("div");
      chips.className = "vcard-chips";
      (w.synonyms || []).forEach(function (s) {
        var c = document.createElement("span"); c.className = "v-chip syn"; c.textContent = s; chips.appendChild(c);
      });
      (w.antonyms || []).forEach(function (a) {
        var c = document.createElement("span"); c.className = "v-chip ant"; c.textContent = "≠ " + a; chips.appendChild(c);
      });

      var foot = document.createElement("div");
      foot.className = "vcard-foot";
      var bLearn = document.createElement("button");
      bLearn.type = "button";
      bLearn.className = "mini-btn" + (st === "learning" ? " is-on-warn" : "");
      bLearn.textContent = st === "learning" ? "● Reviewing" : "Review later";
      bLearn.addEventListener("click", function () {
        setWordStatus(w.word, mastery[key] === "learning" ? "reset" : "learning");
        renderBank();
      });
      var bMaster = document.createElement("button");
      bMaster.type = "button";
      bMaster.className = "mini-btn" + (st === "mastered" ? " is-on-good" : "");
      bMaster.textContent = st === "mastered" ? "✓ Mastered" : "Mark mastered";
      bMaster.addEventListener("click", function () {
        setWordStatus(w.word, mastery[key] === "mastered" ? "reset" : "mastered");
        renderBank();
      });
      foot.appendChild(bLearn);
      foot.appendChild(bMaster);

      card.appendChild(head);
      card.appendChild(def);
      card.appendChild(ex);
      card.appendChild(tip);
      card.appendChild(chips);
      card.appendChild(foot);
      grid.appendChild(card);
    });
  }

  // ---------- 3. Context Quiz ----------
  var quizItems = [], quizIdx = 0, quizResults = [], quizDone = false;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function startQuiz() {
    var pool = filteredWords();
    if (pool.length < 5) pool = ALL.slice();
    // Prioritize words not yet mastered
    var unmastered = shuffle(pool.filter(function (w) { return mastery[w.word.toLowerCase()] !== "mastered"; }));
    var masteredPool = shuffle(pool.filter(function (w) { return mastery[w.word.toLowerCase()] === "mastered"; }));
    quizItems = unmastered.concat(masteredPool).slice(0, 5);
    quizIdx = 0;
    quizResults = [];
    quizDone = false;
    renderQuiz();
  }

  function renderQuiz() {
    var host = $("vq-stage");
    host.innerHTML = "";
    if (quizDone) {
      var right = quizResults.filter(Boolean).length;
      var box = document.createElement("div");
      box.className = "quiz-result vq-result";
      var score = document.createElement("div");
      score.className = "vq-score-big";
      score.textContent = right + " / " + quizItems.length;
      var h3 = document.createElement("h3");
      h3.textContent = right === quizItems.length ? "Clean sweep! Your vocab is sharp."
        : right >= 4 ? "Strong precision on Words in Context."
        : right >= 2 ? "Good drill. Review the missed words below."
        : "Every miss now is a trap avoided on test day.";
      var sub = document.createElement("p");
      sub.className = "qr-sub";
      sub.textContent = "Correct words were marked Mastered, and missed words were queued in Still learning.";
      var list = document.createElement("ul");
      list.className = "vq-summary";
      quizItems.forEach(function (w, i) {
        var li = document.createElement("li");
        var dot = document.createElement("span");
        dot.className = "dot " + (quizResults[i] ? "ok" : "no");
        dot.textContent = quizResults[i] ? "✓" : "✕";
        var txt = document.createElement("div");
        var b = document.createElement("b"); b.textContent = w.word;
        var sm = document.createElement("small"); sm.textContent = " — " + w.definition;
        txt.appendChild(b); txt.appendChild(sm);
        li.appendChild(dot); li.appendChild(txt);
        list.appendChild(li);
      });
      var row = document.createElement("div");
      row.className = "btn-row center";
      var again = document.createElement("button");
      again.type = "button"; again.className = "btn btn-dark";
      again.textContent = "New 5-word quiz →";
      again.addEventListener("click", startQuiz);
      var back = document.createElement("button");
      back.type = "button"; back.className = "btn btn-ghost";
      back.textContent = "Review flashcards";
      back.addEventListener("click", function () { setMode("cards"); });
      row.appendChild(again); row.appendChild(back);
      box.appendChild(score); box.appendChild(h3); box.appendChild(sub); box.appendChild(list); box.appendChild(row);
      host.appendChild(box);
      if (right >= 4 && window.Upscore && window.Upscore.confetti) window.Upscore.confetti(host);
      return;
    }

    var w = quizItems[quizIdx];
    var opts = shuffle([w.word].concat((w.distractors || []).slice(0, 3)));
    var correctIdx = opts.indexOf(w.word);

    var head = document.createElement("div");
    head.className = "vq-head";
    var count = document.createElement("span");
    count.className = "vq-count";
    count.textContent = "Question " + (quizIdx + 1) + " of " + quizItems.length;
    var segs = document.createElement("div");
    segs.className = "vq-segs";
    for (var i = 0; i < quizItems.length; i++) {
      var s = document.createElement("i");
      if (i < quizResults.length) s.className = quizResults[i] ? "ok" : "no";
      else if (i === quizIdx) s.className = "now";
      segs.appendChild(s);
    }
    head.appendChild(count); head.appendChild(segs);

    var card = document.createElement("article");
    card.className = "q";
    var tags = document.createElement("div");
    tags.className = "q-tags";
    var t1 = document.createElement("span"); t1.className = "tag sec-rw"; t1.textContent = "Words in Context";
    var t2 = document.createElement("span"); t2.className = "tag"; t2.textContent = w.category;
    var t3 = document.createElement("span"); t3.className = "tag level"; t3.textContent = w.level;
    tags.appendChild(t1); tags.appendChild(t2); tags.appendChild(t3);

    var passage = document.createElement("p");
    passage.className = "q-passage";
    passage.textContent = w.contextSentence;

    var prompt = document.createElement("p");
    prompt.className = "q-prompt";
    prompt.textContent = "Which choice completes the text with the most logical and precise word?";

    var ul = document.createElement("ul");
    ul.className = "choices";
    var fb = document.createElement("div");
    fb.className = "feedback";
    fb.hidden = true;
    var nextRow = document.createElement("div");
    nextRow.className = "vq-next-row";
    nextRow.hidden = true;
    var nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "btn btn-dark";
    nextBtn.textContent = quizIdx === quizItems.length - 1 ? "See results →" : "Next word →";
    nextBtn.addEventListener("click", function () {
      if (quizIdx === quizItems.length - 1) quizDone = true;
      else quizIdx++;
      renderQuiz();
    });
    nextRow.appendChild(nextBtn);

    var btns = [];
    opts.forEach(function (opt, idx) {
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      b.className = "choice";
      var lt = document.createElement("span"); lt.className = "letter"; lt.textContent = letters[idx];
      var tx = document.createElement("span"); tx.textContent = opt;
      b.appendChild(lt); b.appendChild(tx);
      b.addEventListener("click", function () {
        var ok = idx === correctIdx;
        quizResults[quizIdx] = ok;
        setWordStatus(w.word, ok ? "mastered" : "learning");
        btns.forEach(function (btn, k) {
          btn.disabled = true;
          if (k === correctIdx) btn.classList.add("correct");
        });
        if (!ok) b.classList.add("wrong");
        fb.innerHTML = "";
        var st = document.createElement("strong");
        st.className = ok ? "good" : "bad";
        st.textContent = ok ? "Correct — " + w.word + " (" + w.pos + ")" : "Not quite — the answer is " + letters[correctIdx] + ": " + w.word + " (" + w.pos + ")";
        var p1 = document.createElement("p"); p1.textContent = w.definition + " " + w.satTip;
        fb.appendChild(st); fb.appendChild(p1);
        fb.hidden = false;
        nextRow.hidden = false;
      });
      btns.push(b);
      li.appendChild(b);
      ul.appendChild(li);
    });

    card.appendChild(tags);
    card.appendChild(passage);
    card.appendChild(prompt);
    card.appendChild(ul);
    card.appendChild(fb);
    card.appendChild(nextRow);
    host.appendChild(head);
    host.appendChild(card);
  }

  // ---------- Auth & D1 sync ----------
  if (window.Upscore && window.Upscore.me) {
    window.Upscore.me.then(function (d) {
      if (d && d.user) {
        signedIn = true;
        var serverWords = (d.stats && d.stats.vocab && d.stats.vocab.words) || {};
        // Merge server words over local
        Object.keys(serverWords).forEach(function (k) { mastery[k] = serverWords[k]; });
        writeLocal(mastery);
        if ($("save-banner")) $("save-banner").hidden = true;
        updateSummary();
        if (mode === "cards") renderCard();
        else if (mode === "bank") renderBank();
      } else {
        if ($("save-banner")) $("save-banner").hidden = false;
      }
    });
  }

  // YouTube links
  var cfg = window.UPSCORE || {};
  if (cfg.youtubeChannel) {
    document.querySelectorAll("[data-yt]").forEach(function (a) {
      a.href = cfg.youtubeChannel + "?sub_confirmation=1";
    });
  }

  updateSummary();
  renderCard();
})();
