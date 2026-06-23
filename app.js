/* =========================================================================
   Codex — country-code lookup
   Vanilla JS, no dependencies. Data lives in window.COUNTRIES (data.js).
   ========================================================================= */
(function () {
  "use strict";

  var C = (window.COUNTRIES || []).slice();

  /* ---- tiny DOM helper ---------------------------------------------- */
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") n.className = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (text != null) n.textContent = text;
    return n;
  }
  var $ = function (sel) { return document.querySelector(sel); };

  /* ---- elements ------------------------------------------------------ */
  var input    = $("#codeInput");
  var seg      = $("#seg");
  var segBtns  = Array.prototype.slice.call(seg.querySelectorAll(".seg__btn"));
  var suggest  = $("#suggest");
  var stage    = $("#stage");
  var hint     = $("#fieldHint");
  var examples = $("#examples");
  var toastEl  = $("#toast");

  var mode = "a2";          // "a2" | "a3"
  var activeIndex = -1;     // highlighted suggestion
  var currentList = [];     // suggestions currently shown

  var FLAG = function (a2) { return "https://flagcdn.com/" + a2.toLowerCase() + ".svg"; };

  /* ---- flag with graceful monogram fallback ------------------------- */
  function flagFigure(c) {
    var wrap = el("div", { class: "flag" });
    var img = new Image();
    img.src = FLAG(c.a2);
    img.alt = "Flag of " + c.n;
    img.decoding = "async";
    img.onerror = function () {
      wrap.textContent = "";
      wrap.appendChild(el("span", { class: "flag__fallback" }, c.a2));
    };
    wrap.appendChild(img);
    return wrap;
  }
  function flagThumb(c) {
    var img = new Image();
    img.className = "suggest__flag";
    img.src = FLAG(c.a2);
    img.alt = "";
    img.decoding = "async";
    img.onerror = function () {
      var b = el("span", { class: "suggest__flag", style: "display:grid;place-items:center;font:700 .6rem var(--mono)" }, c.a2);
      if (img.parentNode) img.parentNode.replaceChild(b, img);
    };
    return img;
  }

  /* ---- resolver ------------------------------------------------------ */
  function resolve(raw) {
    var q = raw.trim();
    if (!q) return { state: "empty" };
    var Q = q.toUpperCase();
    var primary = mode === "a3" ? "a3" : "a2";
    var other   = mode === "a3" ? "a2" : "a3";

    // 1. exact match in the selected field
    var hit = find(function (c) { return c[primary] === Q; });
    if (hit) return { state: "match", country: hit };

    // 2. exact match in the other length, or numeric code → auto-adapt
    var alt = find(function (c) { return c[other] === Q; });
    if (!alt && /^[0-9]{1,3}$/.test(Q)) {
      var num = ("000" + Q).slice(-3);
      alt = find(function (c) { return c.num === num; });
    }
    if (alt) return { state: "match", country: alt, viaOther: alt[other] === Q ? other : null };

    // 3. partial: code prefixes first, then name contains
    var codeHits = C.filter(function (c) { return c[primary].indexOf(Q) === 0; });
    var seen = {};
    codeHits.forEach(function (c) { seen[c.a2] = 1; });
    var nameHits = C.filter(function (c) {
      return !seen[c.a2] &&
        (c.n.toUpperCase().indexOf(Q) !== -1 || c.o.toUpperCase().indexOf(Q) !== -1);
    });
    var list = codeHits.concat(nameHits);

    if (list.length === 1) return { state: "match", country: list[0] };
    if (list.length === 0) return { state: "none", q: Q };
    return { state: "suggest", list: list, q: Q };
  }
  function find(fn) { for (var i = 0; i < C.length; i++) if (fn(C[i])) return C[i]; return null; }

  /* ---- render: result card ------------------------------------------ */
  function regionLine(c) {
    var parts = [c.reg, c.sub].filter(Boolean);
    return parts.length ? parts.join(" · ") : "Territory";
  }
  function statusTag(c) {
    if (c.un)  return { label: "UN member state", cls: "tag tag--un" };
    if (c.ind) return { label: "Sovereign state", cls: "tag" };
    return { label: "Dependent territory", cls: "tag" };
  }

  function codeCell(label, value) {
    var btn = el("button", { class: "code", type: "button" });
    btn.appendChild(el("span", { class: "code__label" }, label));
    btn.appendChild(el("span", { class: "code__val" }, value || "—"));
    var ic = el("span", { class: "code__copy", html:
      '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>' });
    btn.appendChild(ic);
    if (value) btn.addEventListener("click", function () { copy(value); });
    else btn.disabled = true;
    return btn;
  }

  function factRow(term, ddNode) {
    var row = el("div");
    row.appendChild(el("dt", null, term));
    if (typeof ddNode === "string") ddNode = el("dd", { title: ddNode }, ddNode);
    row.appendChild(ddNode);
    return row;
  }

  function renderCard(c) {
    var card = el("article", { class: "card" });
    card.appendChild(flagFigure(c));

    var head = el("div", { class: "card__head" });
    head.appendChild(el("p", { class: "card__region" }, regionLine(c)));
    head.appendChild(el("h2", { class: "card__name" }, c.n));
    if (c.o && c.o !== c.n) head.appendChild(el("p", { class: "card__official" }, c.o));

    var codes = el("div", { class: "codes" });
    codes.appendChild(codeCell("Alpha-2", c.a2));
    codes.appendChild(codeCell("Alpha-3", c.a3));
    codes.appendChild(codeCell("Numeric", c.num));
    head.appendChild(codes);

    var dl = el("dl", { class: "facts" });
    dl.appendChild(factRow("Capital", c.cap || "—"));
    dl.appendChild(factRow("Calling code", c.dial || "—"));

    var curDd = el("dd");
    if (c.cur) {
      curDd.appendChild(document.createTextNode(c.cur.n + " "));
      curDd.appendChild(el("span", { class: "sym" }, "(" + c.cur.c + ")"));
      curDd.title = c.cur.n + " (" + c.cur.c + ")" + (c.cur.s ? " · " + c.cur.s : "");
    } else { curDd.textContent = "—"; }
    dl.appendChild(factRow("Currency", curDd));

    var langs = (c.lang && c.lang.length) ? c.lang.join(", ") : "—";
    dl.appendChild(factRow("Languages", langs));

    var tldDd = el("dd", { class: "sym", title: c.tld || "" }, c.tld || "—");
    dl.appendChild(factRow("Internet", tldDd));

    var st = statusTag(c);
    var stDd = el("dd"); stDd.appendChild(el("span", { class: st.cls }, st.label));
    dl.appendChild(factRow("Status", stDd));

    head.appendChild(dl);
    card.appendChild(head);

    if (c.ll && c.ll.length === 2) {
      var foot = el("div", { class: "card__foot" });
      var lat = c.ll[0], lng = c.ll[1];
      var a = el("a", {
        class: "maplink",
        href: "https://www.openstreetmap.org/?mlat=" + lat + "&mlon=" + lng + "#map=4/" + lat + "/" + lng,
        target: "_blank", rel: "noopener",
        html: 'View on the map <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>'
      });
      foot.appendChild(a);
      card.appendChild(foot);
    }

    setStage(card);
    setHint("match");
  }

  /* ---- render: empty + none states ---------------------------------- */
  function renderEmpty() {
    var box = el("div", { class: "placeholder" });
    box.appendChild(el("span", { html:
      '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="11" cy="11" r="7.5"/><path d="M16.5 16.5 21 21" stroke-linecap="round"/><path d="M11 6v10M6 11h10" stroke-width="1" opacity=".5"/></svg>' }));
    box.appendChild(el("h2", null, "Awaiting a code"));
    var p = el("p");
    p.appendChild(document.createTextNode("Type a "));
    p.appendChild(el("code", null, mode === "a3" ? "JPN" : "JP"));
    p.appendChild(document.createTextNode(" above — or a country's name — to see where it lands."));
    box.appendChild(p);
    setStage(box);
    setHint("idle");
  }

  function renderNone(q) {
    var box = el("div", { class: "placeholder" });
    box.appendChild(el("span", { html:
      '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="11" cy="11" r="7.5"/><path d="M16.5 16.5 21 21M8.3 8.3l5.4 5.4M13.7 8.3l-5.4 5.4" stroke-linecap="round"/></svg>' }));
    box.appendChild(el("h2", null, "No match for “" + q + "”"));
    box.appendChild(el("p", null, "That isn't a known " + (mode === "a3" ? "alpha-3" : "alpha-2") + " code or country name. Check the spelling, or try the other code length."));
    setStage(box);
    setHint("none");
  }

  function setStage(node) { stage.textContent = ""; stage.appendChild(node); }

  /* ---- render: suggestions ------------------------------------------ */
  function nameWithHighlight(name, Q) {
    var span = el("span", { class: "suggest__name" });
    var i = name.toUpperCase().indexOf(Q);
    if (i === -1 || !Q) { span.textContent = name; return span; }
    span.appendChild(document.createTextNode(name.slice(0, i)));
    span.appendChild(el("b", null, name.slice(i, i + Q.length)));
    span.appendChild(document.createTextNode(name.slice(i + Q.length)));
    return span;
  }

  function openSuggest(list, Q) {
    currentList = list;
    activeIndex = -1;
    suggest.textContent = "";
    list.forEach(function (c, idx) {
      var li = el("li", { class: "suggest__opt", role: "option", id: "opt-" + idx, "aria-selected": "false" });
      li.appendChild(flagThumb(c));
      li.appendChild(nameWithHighlight(c.n, Q));
      li.appendChild(el("span", { class: "suggest__code" }, mode === "a3" ? c.a3 : c.a2));
      li.addEventListener("mousedown", function (e) { e.preventDefault(); choose(c); });
      li.addEventListener("mousemove", function () { setActive(idx); });
      suggest.appendChild(li);
    });
    suggest.hidden = false;
    input.setAttribute("aria-expanded", "true");
    setHint(list.length + " found");
  }

  function closeSuggest() {
    suggest.hidden = true;
    suggest.textContent = "";
    currentList = [];
    activeIndex = -1;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }

  function setActive(idx) {
    var opts = suggest.children;
    if (!opts.length) return;
    if (idx < 0) idx = opts.length - 1;
    if (idx >= opts.length) idx = 0;
    if (activeIndex > -1 && opts[activeIndex]) {
      opts[activeIndex].classList.remove("is-active");
      opts[activeIndex].setAttribute("aria-selected", "false");
    }
    activeIndex = idx;
    var node = opts[activeIndex];
    node.classList.add("is-active");
    node.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", node.id);
    node.scrollIntoView({ block: "nearest" });
  }

  function choose(c) {
    input.value = mode === "a3" ? c.a3 : c.a2;
    closeSuggest();
    renderCard(c);
  }

  /* ---- hint chip ----------------------------------------------------- */
  function setHint(kind) {
    var map = { idle: "type a code", match: "match", none: "no match" };
    hint.textContent = map[kind] || kind;
    hint.style.color = kind === "match" ? "var(--accent)" : "";
  }

  /* ---- main input handler ------------------------------------------- */
  function handleInput() {
    var res = resolve(input.value);
    if (res.state === "suggest") { openSuggest(res.list, res.q); return; }
    closeSuggest();
    if (res.state === "empty") { renderEmpty(); return; }
    if (res.state === "none")  { renderNone(res.q); return; }
    if (res.state === "match") {
      if (res.viaOther) setMode(res.viaOther);   // typed the other length → adapt toggle
      renderCard(res.country);
    }
  }

  /* ---- mode toggle --------------------------------------------------- */
  function setMode(next) {
    if (next === mode) return;
    mode = next;
    seg.setAttribute("data-mode", mode);
    segBtns.forEach(function (b) {
      var on = b.getAttribute("data-mode") === mode;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
    input.placeholder = mode === "a3" ? "JPN" : "JP";
  }

  segBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      setMode(b.getAttribute("data-mode"));
      handleInput();
      input.focus();
    });
  });

  /* ---- keyboard on input -------------------------------------------- */
  input.addEventListener("keydown", function (e) {
    var open = !suggest.hidden;
    if (e.key === "ArrowDown") { if (open) { e.preventDefault(); setActive(activeIndex + 1); } }
    else if (e.key === "ArrowUp") { if (open) { e.preventDefault(); setActive(activeIndex - 1); } }
    else if (e.key === "Enter") {
      if (open && currentList.length) {
        e.preventDefault();
        choose(currentList[activeIndex > -1 ? activeIndex : 0]);
      }
    } else if (e.key === "Escape") {
      if (open) { e.preventDefault(); closeSuggest(); }
      else { input.value = ""; handleInput(); }
    }
  });

  input.addEventListener("input", handleInput);
  input.addEventListener("focus", function () {
    if (input.value.trim()) handleInput();
  });
  document.addEventListener("click", function (e) {
    if (!suggest.hidden && !e.target.closest(".field")) closeSuggest();
  });

  /* ---- examples + random -------------------------------------------- */
  examples.addEventListener("click", function (e) {
    var chip = e.target.closest(".chip");
    if (!chip) return;
    if (chip.id === "randomBtn") {
      var c = C[Math.floor(Math.random() * C.length)];
      setMode("a2");
      input.value = c.a2;
      closeSuggest();
      renderCard(c);
      input.focus();
      return;
    }
    var code = chip.getAttribute("data-code");
    if (!code) return;
    setMode(code.length === 3 ? "a3" : "a2");
    input.value = code;
    handleInput();
    input.focus();
  });

  /* ---- copy + toast -------------------------------------------------- */
  var toastTimer;
  function toast(node) {
    toastEl.textContent = "";
    toastEl.appendChild(node);
    toastEl.hidden = false;
    requestAnimationFrame(function () { toastEl.classList.add("is-on"); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-on");
      setTimeout(function () { toastEl.hidden = true; }, 240);
    }, 1500);
  }
  function copy(text) {
    var done = function () {
      var frag = document.createDocumentFragment();
      frag.appendChild(document.createTextNode("Copied "));
      frag.appendChild(el("b", null, text));
      toast(frag);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallbackCopy.bind(null, text, done));
    } else { fallbackCopy(text, done); }
  }
  function fallbackCopy(text, done) {
    try {
      var ta = el("textarea"); ta.value = text;
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); document.body.removeChild(ta);
      done();
    } catch (err) { /* clipboard unavailable — silently ignore */ }
  }

  /* ---- theme toggle -------------------------------------------------- */
  var THEME_KEY = "codex-theme";
  var themeBtn = $("#themeToggle");
  function applyTheme(t) {
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
    else document.documentElement.removeAttribute("data-theme");
  }
  (function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (saved) applyTheme(saved);
  })();
  themeBtn.addEventListener("click", function () {
    var current = document.documentElement.getAttribute("data-theme");
    if (!current) {
      var sysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      current = sysDark ? "dark" : "light";
    }
    var next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  });

  /* ---- boot ---------------------------------------------------------- */
  var countEl = $("#count");
  if (countEl) countEl.textContent = String(C.length);
  renderEmpty();
})();
