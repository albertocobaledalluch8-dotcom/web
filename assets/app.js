(function () {
  "use strict";

  var KEY = "idioma";
  var main = document.getElementById("main");
  var panel = document.getElementById("panel");
  var photo = document.getElementById("photo");
  var ORDER = ["timeline", "projects", "story", "next", "contact"];
  var ICON = { timeline: "briefcase", projects: "rocket", story: "person", next: "compass", contact: "mail" };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var cache = {};
  var current;
  var shown = null;      // panel abierto
  var fromHome = false;  // se abrió desde la portada: "atrás" lo cierra
  var lastDoor = null;
  var wanted = null;     // parada del mapa que hay que abrir

  // Crea un elemento; los textos entran siempre como texto, nunca como HTML.
  function el(tag, attrs) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    Array.prototype.slice.call(arguments, 2).forEach(function (child) {
      if (child) node.append(child);
    });
    return node;
  }
  function p(text, cls) { return text ? el("p", cls ? { class: cls } : {}, text) : null; }

  function icon(name, cls) {
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    var path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "icon" + (cls ? " " + cls : ""));
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", window.ICONS[name] || window.ICONS.briefcase);
    svg.append(path);
    return svg;
  }
  // Curva que une una parada con la siguiente
  function arc() {
    var svg = icon("", "arc");
    svg.setAttribute("viewBox", "0 0 100 24");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.firstChild.setAttribute("d", "M0 23C25 0 75 0 100 23");
    return svg;
  }
  function chip(name) { return el("span", { class: "chip" }, icon(name)); }

  function pairs(list, cls) {
    if (!list || !list.length) return null;
    var dl = el("dl", { class: cls });
    list.forEach(function (x) { dl.append(el("div", {}, icon(x.icon || "target"), el("dt", {}, x.label), el("dd", {}, x.text))); });
    return dl;
  }

  function animate(details, open) {
    var body = details.querySelector(".body");
    if (reduced.matches || !body.animate) { details.open = open; return; }
    var from = details.open ? body.offsetHeight : 0;
    if (details._anim) details._anim.cancel();
    details.open = true;
    details.classList.toggle("closing", !open);
    var to = open ? body.scrollHeight : 0;
    var anim = body.animate(
      { height: [from + "px", to + "px"], opacity: open ? [0.2, 1] : [1, 0] },
      { duration: 320, easing: "cubic-bezier(.2, .7, .2, 1)" }
    );
    details._anim = anim;
    anim.onfinish = function () {
      details.open = open;
      details.classList.remove("closing");
      details._anim = null;
    };
  }
  function isOpen(d) { return d.open && !d.classList.contains("closing"); }

  function fold(id, summaryParts, bodyParts, openIds) {
    var summary = el.apply(null, ["summary", {}].concat(summaryParts, el("span", { class: "mark", "aria-hidden": "true" })));
    var inner = el.apply(null, ["div", { class: "inner" }].concat(bodyParts));
    var d = el("details", { id: id }, summary, el("div", { class: "body" }, inner));
    if (openIds.indexOf(id) > -1) d.open = true;
    summary.addEventListener("click", function (e) {
      e.preventDefault();
      animate(d, !isOpen(d));
    });
    return d;
  }

  // ---------- contenido de cada panel ----------
  var build = {
    timeline: function (t) {
      var box = el("div");
      t.timeline.forEach(function (x) {
        var list = null;
        if (x.bullets && x.bullets.length) {
          list = el("ul", { class: "bullets" });
          x.bullets.forEach(function (b) { list.append(el("li", {}, b + ".")); });
        }
        box.append(fold(x.id, [
          chip(x.icon),
          el("span", { class: "name" }, x.org, el("span", { class: "sub" }, x.role)),
          el("span", { class: "year" }, x.year)
        ], [
          el("p", { class: "meta" },
            el("span", {}, icon("calendar", "small"), x.dates),
            el("span", {}, icon("pin", "small"), x.place)),
          p(x.hook, "hook"), p(x.note), list,
          x.learned ? pairs([{ icon: "bulb", label: t.ui.learned, text: x.learned }], "points") : null
        ], openIds()));
      });
      return box;
    },
    projects: function (t) {
      var box = el("div");
      t.projects.forEach(function (x) {
        box.append(fold(x.id, [
          chip(x.icon),
          el("span", { class: "name" }, x.title, el("span", { class: "sub" }, x.subtitle)),
          el("span", { class: "year" }, x.year)
        ], [p(x.hook, "hook"), p(x.intro), pairs(x.points, "points")], openIds()));
      });
      return box;
    },
    story: function (t) {
      var box = el("div");
      t.story.forEach(function (x) {
        box.append(fold(x.id, [chip(x.icon), el("span", { class: "name" }, x.title), el("span", { class: "year" })],
          x.text.map(function (s) { return p(s); }), openIds()));
      });
      return box;
    },
    next: function (t) {
      var box = el("div", { class: "prose" });
      t.next.forEach(function (s) { box.append(p(s)); });
      box.append(pairs(t.intro.facts, "points facts"));
      return box;
    },
    contact: function (t) {
      function row(name, href, text) { return el("li", {}, el("a", { href: href }, chip(name), el("span", {}, text.replace("/in/", "/in/\u200b")))); }
      return el("div", { class: "prose" }, p(t.contact), el("ul", { class: "links" },
        row("mail", "mailto:" + t.person.email, t.person.email),
        row("linkedin", t.person.linkedinUrl, t.person.linkedinText),
        row("download", t.ui.cvFile, t.ui.downloadCv)),
        t.photo && t.photo.credit ? el("p", { class: "credit" }, el("a", { href: t.photo.url }, t.photo.credit)) : null);
    }
  };
  function openIds() {
    return Array.prototype.map.call(panel.querySelectorAll("details[open]"), function (d) { return d.id; });
  }

  function langButton(t) {
    var b = el("button", { type: "button", class: "lang", lang: t.lang === "es" ? "en" : "es", "aria-label": t.ui.switchLabel + ". " + t.ui.switchAria },
      icon("languages", "small"), t.ui.switchLabel);
    b.addEventListener("click", function () {
      var next = current === "es" ? "en" : "es";
      var inPanel = panel.contains(b);
      load(next).then(function () {
        save(next);
        (inPanel ? panel : main).querySelector(".lang").focus();
      });
    });
    return b;
  }

  function toggleAll(box, ui) {
    var items = Array.prototype.slice.call(box.querySelectorAll("details"));
    if (items.length < 2) return null;
    var b = el("button", { type: "button", class: "toggle" });
    function sync() { b.textContent = items.every(isOpen) ? ui.closeAll : ui.openAll; }
    b.addEventListener("click", function () {
      var open = !items.every(isOpen);
      items.forEach(function (d) { if (isOpen(d) !== open) animate(d, open); });
      b.textContent = open ? ui.closeAll : ui.openAll;
    });
    items.forEach(function (d) { d.addEventListener("toggle", sync); });
    sync();
    return el("div", { class: "tools" }, b);
  }

  function fillPanel(t, id) {
    var box = build[id](t);
    var shut = el("button", { type: "button", class: "shut", "aria-label": t.ui.close }, icon("close"));
    shut.addEventListener("click", leave);
    var nextId = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];
    var go = el("button", { type: "button" }, t.ui.next + ": " + t.sections[nextId], icon("arrow"));
    go.addEventListener("click", function () { history.replaceState(null, "", "#" + nextId); sync(); });
    panel.dataset.theme = id;
    panel.replaceChildren(
      el("div", { class: "bar" }, langButton(t), shut),
      el("div", { class: "hero" }, icon(ICON[id], "ghost"),
        el("h2", { id: "panel-title", tabindex: "-1" }, t.sections[id]), p(t.hints[id])),
      el("div", { class: "content" }, toggleAll(box, t.ui), box, el("div", { class: "after" }, go))
    );
  }

  // ---------- abrir y cerrar: la dirección (#timeline...) manda ----------
  function sync() {
    var id = location.hash.slice(1);
    if (ORDER.indexOf(id) < 0) id = null;
    if (id === shown) return;
    shown = id;
    if (id) {
      panel.replaceChildren();
      fillPanel(cache[current], id);
      panel.classList.remove("leaving");
      if (!panel.open) panel.showModal();
      panel.scrollTop = 0;
      document.body.classList.add("locked");
      document.getElementById("panel-title").focus({ preventScroll: true });
      var entry = wanted && document.getElementById(wanted);
      wanted = null;
      if (entry) { entry.open = true; entry.scrollIntoView({ block: "start" }); }
    } else {
      fromHome = false;
      document.body.classList.remove("locked");
      var done = function () {
        if (shown) return;
        panel.classList.remove("leaving");
        panel.close();
        var door = lastDoor && main.querySelector('[href="#' + lastDoor + '"]');
        if (door) door.focus({ preventScroll: true });
      };
      if (reduced.matches) { done(); return; }
      panel.classList.add("leaving");
      setTimeout(done, 230);
    }
  }
  function leave() {
    if (fromHome) { history.back(); return; }
    history.replaceState(null, "", location.pathname + location.search);
    sync();
  }
  window.addEventListener("hashchange", sync);
  window.addEventListener("popstate", sync);
  panel.addEventListener("cancel", function (e) { e.preventDefault(); leave(); });
  panel.addEventListener("click", function (e) {
    if (e.target === panel && e.clientX < panel.getBoundingClientRect().left) leave();
  });

  function render(t) {
    document.documentElement.lang = t.lang;
    document.title = t.meta.title;
    document.querySelector('meta[name="description"]').content = t.meta.description;

    if (t.photo && t.photo.src && photo.getAttribute("src") !== t.photo.src) {
      photo.onload = function () { photo.classList.add("ready"); };
      photo.src = t.photo.src;
    }

    var doors = el("nav", { class: "doors", "aria-label": t.ui.panels });
    ORDER.forEach(function (id) {
      var a = el("a", { class: "door", "data-theme": id, href: "#" + id }, icon(ICON[id]),
        el("span", { class: "door-text" },
          el("span", { class: "door-name" }, t.sections[id]),
          el("span", { class: "door-hint" }, t.hints[id])));
      a.addEventListener("click", function () { fromHome = true; lastDoor = id; });
      doors.append(a);
    });

    var route = el("ol", { class: "route", "aria-label": t.ui.stops });
    (t.route || []).forEach(function (stop, i) {
      var label = [el("span", { class: "dot" }), el("span", { class: "stop-place" }, stop.place), el("span", { class: "stop-year" }, stop.year)];
      var inner = el.apply(null, [stop.id ? "a" : "span", stop.id ? { class: "stop", href: "#timeline" } : { class: "stop" }].concat(label));
      if (stop.id) inner.addEventListener("click", function () { fromHome = true; lastDoor = "timeline"; wanted = stop.id; });
      var li = el("li", { style: "--i:" + i }, inner);
      if (i < t.route.length - 1) li.append(arc());
      route.append(li);
    });

    main.replaceChildren(
      el("div", { class: "top" }, langButton(t)),
      el("div", { class: "intro" }, el("h1", {}, t.person.name), p(t.intro.tagline, "tagline"), p(t.intro.lead, "lead")),
      el("div", { class: "board" }, route, doors),
      t.photo && t.photo.caption ? el("p", { class: "credit" }, el("a", { href: t.photo.url }, icon("pin", "small"), t.photo.caption)) : ""
    );
    if (shown) fillPanel(t, shown);
  }

  function load(lang) {
    var ready = cache[lang] ? Promise.resolve(cache[lang]) : fetch("content/" + lang + ".json").then(function (r) {
      if (!r.ok) throw new Error("content/" + lang + ".json: " + r.status);
      return r.json();
    });
    return ready.then(function (t) { cache[lang] = t; current = lang; render(t); });
  }

  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* sin almacenamiento */ } }

  var first = saved();
  if (first !== "es" && first !== "en") {
    first = /^(es|ca|gl|eu)\b/i.test(navigator.language || "es") ? "es" : "en";
  }
  load(first).then(sync).catch(function (e) {
    console.error(e);
    main.replaceChildren(el("h1", {}, "Alberto Cobaleda Lluch"),
      el("p", {}, "No se han podido cargar los textos. / The text could not be loaded."));
  });
})();
