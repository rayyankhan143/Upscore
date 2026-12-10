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

  // ---- Scroll progress bar
  var prog = document.querySelector(".scroll-progress");
  if (prog) {
    var setProg = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.setProperty("--p", max > 0 ? Math.min(window.scrollY / max, 1) : 0);
    };
    window.addEventListener("scroll", setProg, { passive: true });
    setProg();
  }

  // ---- Manifesto: split into words that light up as you scroll
  document.querySelectorAll("[data-words]").forEach(function (p) {
    var highlight = /^(phone\.|zero|live,)$/i;
    p.innerHTML = p.textContent.trim().split(/\s+/).map(function (w) {
      var safe = w.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      return '<span class="w' + (highlight.test(w) ? " hl" : "") + '">' + safe + "</span>";
    }).join(" ");
    var words = p.querySelectorAll(".w");
    function paint() {
      var r = p.getBoundingClientRect();
      var vh = window.innerHeight;
      var prog = reduced ? 1 : (vh * 0.85 - r.top) / (r.height + vh * 0.35);
      var n = Math.round(Math.max(0, Math.min(1, prog)) * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle("on", i < n);
    }
    window.addEventListener("scroll", paint, { passive: true });
    window.addEventListener("resize", paint);
    paint();
  });

  // ---- Hero: floating SAT symbols that drift and move away from the cursor
  document.querySelectorAll("canvas.glyphs").forEach(function (cv) {
    if (reduced) return;
    var ctx = cv.getContext("2d");
    var chars = ["x²", "π", "√", "∑", "÷", "≠", "y=mx+b", "%", "a²+b²", "∠", "Δ", ";", "—", "f(x)", "≈", "∞", "A", "B", "C", "D", "1600"];
    var dots = [], W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var mouse = { x: -9999, y: -9999 };
    var running = true;
    function size() {
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(34, Math.max(14, W * H / 38000)));
      dots = [];
      for (var i = 0; i < count; i++) {
        dots.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
          ox: 0, oy: 0,
          s: 12 + Math.random() * 20,
          c: chars[i % chars.length],
          a: 0.08 + Math.random() * 0.16,
          lime: Math.random() < 0.18
        });
      }
    }
    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.x += d.vx; d.y += d.vy;
        if (d.x < -40) d.x = W + 40; if (d.x > W + 40) d.x = -40;
        if (d.y < -40) d.y = H + 40; if (d.y > H + 40) d.y = -40;
        var dx = d.x - mouse.x, dy = d.y - mouse.y, dist = Math.sqrt(dx * dx + dy * dy);
        var push = dist < 160 ? (160 - dist) / 160 : 0;
        d.ox += ((dist ? dx / dist : 0) * push * 40 - d.ox) * 0.08;
        d.oy += ((dist ? dy / dist : 0) * push * 40 - d.oy) * 0.08;
        ctx.font = "600 " + d.s + "px 'Instrument Serif', Georgia, serif";
        ctx.fillStyle = d.lime ? "rgba(198,244,50," + (d.a + push * 0.6) + ")" : "rgba(244,241,234," + (d.a + push * 0.5) + ")";
        ctx.fillText(d.c, d.x + d.ox, d.y + d.oy);
      }
      requestAnimationFrame(frame);
    }
    var host = cv.closest("section") || cv.parentElement;
    host.addEventListener("pointermove", function (e) {
      var r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    host.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis && !running) { running = true; requestAnimationFrame(frame); }
        running = vis;
      }).observe(cv);
    }
    window.addEventListener("resize", size);
    size();
    requestAnimationFrame(frame);
  });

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

// ---- Accounts: talk to the API, and show "Log in" or your name in the menu.
window.Upscore = window.Upscore || {};
window.Upscore.api = function (path, body) {
  var opts = { credentials: "same-origin", headers: {} };
  if (body !== undefined) {
    opts.method = "POST";
    opts.headers["content-type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  return fetch(path, opts).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (data) {
      if (!r.ok) {
        var err = new Error(data.error || "Something went wrong. Please try again.");
        err.status = r.status;
        throw err;
      }
      return data;
    });
  });
};
window.Upscore.me = window.Upscore.api("/api/me").catch(function () { return { user: null }; });
// Log out buttons (anywhere on the site)
document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-logout]");
  if (!b) return;
  window.Upscore.api("/api/logout", {}).catch(function () {}).then(function () { location.href = "/"; });
});

window.Upscore.me.then(function (data) {
  var u = data && data.user;
  if (!u) return;
  document.documentElement.classList.add("signed-in");
  // Signed in: the menu becomes the student's own menu (no landing-page links).
  if (!document.querySelector(".app-header")) {
    var links = [["/dashboard", "Home"], ["/practice", "Practice"], ["/dashboard#class", "Live class"], ["/account", "Account"]];
    var here = location.pathname.replace(/\.html$/, "");
    var ul = document.querySelector(".nav-links");
    if (ul) {
      ul.innerHTML = "";
      links.forEach(function (l) {
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = l[0]; a.textContent = l[1];
        if (l[0] === here) a.setAttribute("aria-current", "page");
        li.appendChild(a); ul.appendChild(li);
      });
    }
    var mm = document.getElementById("mobile-menu");
    if (mm) {
      mm.innerHTML = "";
      links.forEach(function (l) { var a = document.createElement("a"); a.href = l[0]; a.textContent = l[1]; mm.appendChild(a); });
      var lo = document.createElement("button");
      lo.className = "btn btn-ghost"; lo.type = "button"; lo.setAttribute("data-logout", ""); lo.textContent = "Log out";
      mm.appendChild(lo);
    }
    document.querySelectorAll(".logo").forEach(function (a) { a.href = "/dashboard"; });
    var cta = document.querySelector(".nav-cta");
    if (cta) cta.remove();
  }
  var first = String(u.name || "").split(" ")[0] || "Account";
  document.querySelectorAll("[data-auth-link]").forEach(function (a) {
    a.href = a.classList.contains("nav-account") ? "/account" : "/dashboard";
    a.textContent = "";
    if (a.classList.contains("nav-account")) {
      a.classList.add("signed-in");
      var av = document.createElement("span");
      av.className = "avatar";
      av.textContent = first.charAt(0).toUpperCase();
      var nm = document.createElement("span");
      nm.className = "nav-name";
      nm.textContent = first;
      a.appendChild(av);
      a.appendChild(nm);
      a.setAttribute("aria-label", "Your account");
    } else {
      a.textContent = "Your dashboard";
    }
  });
  document.querySelectorAll("[data-auth-cta]").forEach(function (a) {
    a.href = "/dashboard";
    var arrow = a.querySelector(".arrow");
    a.textContent = "Go to my dashboard ";
    if (arrow) a.appendChild(arrow);
  });
});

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
