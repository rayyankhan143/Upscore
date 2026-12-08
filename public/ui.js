// Shared animations and interactions for every page. You shouldn't need to edit this file.
(function () {
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---- Header: solid on scroll, hide on scroll down, show on scroll up
  var header = document.querySelector(".site-header");
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle("scrolled", y > 20);
      var menuOpen = btn && btn.getAttribute("aria-expanded") === "true";
      header.classList.toggle("hide", !menuOpen && y > 400 && y > lastY + 4);
      if (y < lastY - 4) header.classList.remove("hide");
    }
    lastY = y;
  }

  // ---- Mobile menu
  var btn = document.querySelector(".menu-btn");
  var menu = document.getElementById("mobile-menu");
  if (btn && menu) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.hidden = !open;
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) { btn.setAttribute("aria-expanded", "false"); menu.hidden = true; }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---- Count-up numbers: <span data-count="1480" data-from="1270">
  function countUp(el) {
    var to = parseFloat(el.getAttribute("data-count"));
    var from = parseFloat(el.getAttribute("data-from") || "0");
    if (isNaN(to)) return;
    if (reduced || to === from) { el.textContent = to; return; }
    var dur = 1800, start = null;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      var e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // ---- Reveal on scroll (with small stagger for siblings)
  var revealEls = [].slice.call(document.querySelectorAll(".reveal"));
  revealEls.forEach(function (el) {
    var sibs = el.parentElement ? [].slice.call(el.parentElement.children).filter(function (c) { return c.classList.contains("reveal"); }) : [];
    var i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty("--d", Math.min(i * 0.08, 0.4) + "s");
  });
  function show(el) {
    el.classList.add("is-in");
    el.querySelectorAll("[data-count]").forEach(countUp);
  }
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(show);
  }

  if (!finePointer || reduced) return;

  // ---- Magnetic buttons
  document.querySelectorAll(".magnetic").forEach(function (b) {
    b.addEventListener("mousemove", function (e) {
      var r = b.getBoundingClientRect();
      var x = e.clientX - r.left - r.width / 2;
      var y = e.clientY - r.top - r.height / 2;
      b.style.transform = "translate(" + x * 0.18 + "px," + y * 0.3 + "px)";
    });
    b.addEventListener("mouseleave", function () { b.style.transform = ""; });
  });

  // ---- Spotlight that follows the cursor on bento tiles
  document.querySelectorAll(".tile").forEach(function (t) {
    t.addEventListener("mousemove", function (e) {
      var r = t.getBoundingClientRect();
      t.style.setProperty("--mx", e.clientX - r.left + "px");
      t.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });

  // ---- 3D tilt on the hero score card
  document.querySelectorAll(".tilt").forEach(function (card) {
    var area = card.parentElement;
    area.addEventListener("mousemove", function (e) {
      var r = area.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "perspective(900px) rotateY(" + px * 10 + "deg) rotateX(" + -py * 10 + "deg)";
    });
    area.addEventListener("mouseleave", function () { card.style.transform = ""; });
  });
})();

// ---- Builds one practice question card. Used by the homepage and the practice page.
window.UpscoreQuestion = function (q, label, onAnswer) {
  var letters = ["A", "B", "C", "D"];
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var card = el("article", "q");
  var tags = el("div", "q-tags");
  var isMath = q.section === "math";
  tags.appendChild(el("span", "tag " + (isMath ? "sec-math" : "sec-rw"), (label ? label + " · " : "") + (isMath ? "Math" : "Reading & Writing")));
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

  (q.choices || []).forEach(function (choice, c) {
    var li = el("li");
    var b = el("button", "choice");
    b.type = "button";
    b.appendChild(el("span", "letter", letters[c]));
    b.appendChild(el("span", null, choice));
    b.addEventListener("click", function () {
      var correctIdx = letters.indexOf(q.answer);
      var ok = c === correctIdx;
      buttons.forEach(function (btn, k) {
        btn.disabled = true;
        if (k === correctIdx) btn.classList.add("correct");
      });
      if (!ok) b.classList.add("wrong");
      fb.innerHTML = "";
      fb.appendChild(el("strong", ok ? "good" : "bad", ok ? "Correct! Nice work." : "Not quite. The answer is " + q.answer + "."));
      fb.appendChild(el("p", null, q.explanation));
      fb.hidden = false;
      if (onAnswer) onAnswer(ok);
    });
    buttons.push(b);
    li.appendChild(b);
    ul.appendChild(li);
  });

  card.appendChild(ul);
  card.appendChild(fb);
  return card;
};
