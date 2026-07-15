/* Abiad Mahesar — portfolio engine (rev 3: monochrome / editorial) */
(function () {
  "use strict";
  var D = window.PORTFOLIO;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var flat = [], byId = {};   // gallery photos
  var chapterEls = [];
  var zoom = null;

  var WEBP_W = [512, 1024, 1600, 2400];
  var JPG_W = [1024, 2400];

  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function purl(id, w, ext) { return "assets/photos/" + id + "_" + w + "." + ext; }

  /* reliable lazy loader (works under transforms / horizontal tracks) */
  var lazyIO = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      var pic = en.target, src = pic.querySelector("source"), img = pic.querySelector("img.full");
      if (src && src.dataset.srcset) src.srcset = src.dataset.srcset;
      if (img) { if (img.dataset.srcset) img.srcset = img.dataset.srcset; if (img.dataset.src) img.src = img.dataset.src; }
      lazyIO.unobserve(pic);
    });
  }, { rootMargin: "1200px 2600px" });

  function upTo(arr, m) { var a = arr.filter(function (w) { return w <= m; }); return a.length ? a : [arr[0]]; }
  /* responsive <picture>; opts: {alt,sizes,cls,ioLazy,priority,maxW} */
  function buildPicture(id, opts) {
    opts = opts || {};
    var maxW = opts.maxW || 1600;
    var ww = upTo(WEBP_W, maxW), jw = upTo(JPG_W, maxW);
    var webset = ww.map(function (w) { return purl(id, w, "webp") + " " + w + "w"; }).join(", ");
    var jpgset = jw.map(function (w) { return purl(id, w, "jpg") + " " + w + "w"; }).join(", ");
    var jpg1 = purl(id, jw[0], "jpg");
    var pic = document.createElement("picture");
    var src = document.createElement("source"); src.type = "image/webp"; src.sizes = opts.sizes || "100vw";
    var img = document.createElement("img");
    img.className = "full" + (opts.cls ? " " + opts.cls : "");
    img.alt = opts.alt || ""; img.decoding = "async"; img.sizes = opts.sizes || "100vw";
    var onload = function () { img.classList.add("loaded"); };
    if (opts.ioLazy) {
      src.dataset.srcset = webset; img.dataset.srcset = jpgset; img.dataset.src = jpg1;
      img.addEventListener("load", onload);
      pic.appendChild(src); pic.appendChild(img);
      lazyIO.observe(pic);
    } else {
      src.srcset = webset; img.srcset = jpgset; img.src = jpg1;
      if (opts.priority) img.fetchPriority = "high";
      if (img.complete && img.naturalWidth) img.classList.add("loaded"); else img.addEventListener("load", onload);
      pic.appendChild(src); pic.appendChild(img);
    }
    return { pic: pic, img: img };
  }
  function lqImg(p) { var i = el("img", "lq"); i.src = p.lqip; i.alt = ""; i.setAttribute("aria-hidden", "true"); return i; }

  /* word split reveal */
  function splitWords(node, text) {
    node.classList.add("reveal-words"); node.innerHTML = "";
    text.split(/\s+/).forEach(function (word, i) {
      var w = el("span", "w"), inner = el("span", null, word);
      inner.style.transitionDelay = Math.min(i * 0.04, 0.5) + "s";
      w.appendChild(inner); node.appendChild(w); node.appendChild(document.createTextNode(" "));
    });
  }

  /* =========================================================
     SHADER — muddy monochrome noise (no gold)
     ========================================================= */
  function initShader() {
    var cv = document.getElementById("shader");
    var gl = cv.getContext("webgl") || cv.getContext("experimental-webgl");
    if (!gl) { cv.style.display = "none"; return; }
    var vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    var fs = [
      "precision mediump float;uniform vec2 u_res;uniform float u_time;uniform vec2 u_mouse;",
      "float h(vec2 x){return fract(sin(dot(x,vec2(41.3,289.1)))*43758.5453);}",
      "float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);",
      "float a=h(i),b=h(i+vec2(1,0)),c=h(i+vec2(0,1)),d=h(i+vec2(1,1));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}",
      "float fbm(vec2 x){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(x);x*=2.02;a*=.5;}return v;}",
      "void main(){vec2 uv=gl_FragCoord.xy/u_res.xy;float ar=u_res.x/u_res.y;vec2 p=uv;p.x*=ar;float t=u_time*0.018;",
      "vec2 mp=u_mouse;mp.x*=ar;float infl=smoothstep(0.55,0.0,length(p-mp));",  // cursor influence
      "p+=(p-mp)*infl*0.10;",                                                    // fog parts around cursor
      "vec2 q=vec2(fbm(p*1.5+t),fbm(p*1.5+vec2(3.1,1.7)-t));q+=infl*0.28;",
      "vec2 r=vec2(fbm(p*1.5+q*1.4+t*0.7),fbm(p*1.5+q*1.4+vec2(8.3,2.8)));float f=fbm(p*1.6+r*1.2);",
      "vec3 c0=vec3(0.043,0.039,0.031),c1=vec3(0.100,0.086,0.064),c2=vec3(0.175,0.150,0.112),c3=vec3(0.300,0.270,0.225);",
      "vec3 col=mix(c0,c1,smoothstep(0.15,0.6,f));col=mix(col,c2,smoothstep(0.55,0.85,f)*0.85);",
      "col=mix(col,c3,smoothstep(0.80,1.0,f)*0.5);",
      "col=mix(col,c3,infl*0.30);col+=infl*0.03;",                              // gentle glow near cursor
      "float vig=smoothstep(1.25,0.25,length(uv-0.5));col*=0.62+0.38*vig;",
      "gl_FragColor=vec4(col,1.0);}"
    ].join("\n");
    function sh(ty, s) { var o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(pr, "u_res"), uTime = gl.getUniformLocation(pr, "u_time"), uMouse = gl.getUniformLocation(pr, "u_mouse");
    var scale = 0.65;
    function resize() { var w = Math.round(innerWidth * scale), hh = Math.round(innerHeight * scale); cv.width = w; cv.height = hh; gl.viewport(0, 0, w, hh); gl.uniform2f(uRes, w, hh); }
    resize(); window.addEventListener("resize", resize);
    // cursor tracking (gl y is bottom-up); smoothed follow
    var mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5;
    window.addEventListener("pointermove", function (e) { tmx = e.clientX / innerWidth; tmy = 1 - e.clientY / innerHeight; }, { passive: true });
    var start = performance.now();
    function frame(now) {
      mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06;
      gl.uniform1f(uTime, (now - start) / 1000); gl.uniform2f(uMouse, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduce) requestAnimationFrame(frame);
    }
    if (reduce) { gl.uniform2f(uMouse, 0.5, 0.5); }
    requestAnimationFrame(frame);
  }

  /* =========================================================
     ZOOM HERO
     ========================================================= */
  var ZBOX = [
    { w: "26vw", h: "26vh" }, { w: "35vw", h: "30vh", top: "-30vh", left: "5vw" },
    { w: "20vw", h: "45vh", top: "-10vh", left: "-25vw" }, { w: "25vw", h: "25vh", left: "27.5vw" },
    { w: "20vw", h: "25vh", top: "27.5vh", left: "5vw" }, { w: "30vw", h: "25vh", top: "27.5vh", left: "-22.5vw" },
    { w: "15vw", h: "15vh", top: "22.5vh", left: "25vw" }
  ];
  var ZSCALE = [4, 5, 6, 5, 6, 8, 9];
  function buildZoom() {
    var stage = document.getElementById("zoomStage"), items = [];
    D.heroSet.forEach(function (p, i) {
      var item = el("div", "zoom-item" + (i === 0 ? " center" : ""));
      var box = el("div", "zoom-box"), g = ZBOX[i] || ZBOX[0];
      box.style.width = g.w; box.style.height = g.h; box.style.position = "relative";
      if (g.top) box.style.top = g.top; if (g.left) box.style.left = g.left;
      var lqb = el("img", "lqb"); lqb.src = p.lqip; lqb.alt = ""; lqb.setAttribute("aria-hidden", "true");
      box.appendChild(lqb);
      // center zooms to fill the screen, so it needs more resolution than the satellites
      var pic = buildPicture(p.id, { alt: "", sizes: i === 0 ? "100vw" : "42vw", maxW: i === 0 ? 1600 : 1024, priority: i === 0 });
      box.appendChild(pic.pic); item.appendChild(box); stage.appendChild(item); items.push(item);
    });
    $("#introKicker").textContent = D.intro.kicker;
    var title = $("#introTitle"); title.classList.add("reveal-words"); title.innerHTML = "";
    D.intro.title.forEach(function (line) {
      var ln = el("span", "ln");
      line.split(/\s+/).forEach(function (word, i) {
        var w = el("span", "w"), inr = el("span", null, word);
        inr.style.transitionDelay = (0.1 + i * 0.05) + "s"; w.appendChild(inr); ln.appendChild(w); ln.appendChild(document.createTextNode(" "));
      });
      title.appendChild(ln);
    });
    D.intro.meta.forEach(function (m) { $("#introMeta").appendChild(el("span", null, m)); });
    zoom = { sec: document.getElementById("hero"), sticky: $(".zoom-sticky"), items: items, hint: document.getElementById("zoomHint"), intro: document.getElementById("zoomIntro"), title: title };
  }
  function heroStatic() { return reduce || window.innerWidth <= 760; }
  function updateZoom(y, vh) {
    if (!zoom) return;
    if (heroStatic()) { zoom.intro.style.opacity = 1; zoom.title.classList.add("in"); return; }
    var dist = zoom.sec.offsetHeight - vh, p = clamp((y - zoom.sec.offsetTop) / dist, 0, 1);
    for (var i = 0; i < zoom.items.length; i++) zoom.items[i].style.transform = "scale(" + (1 + (ZSCALE[i] - 1) * p).toFixed(3) + ")";
    zoom.hint.style.opacity = 1 - smooth(0, 0.12, p);
    var io = smooth(0.72, 0.96, p); zoom.intro.style.opacity = io;
    zoom.sticky.style.setProperty("--land", smooth(0.4, 1, p).toFixed(3));
    if (io > 0.1) zoom.title.classList.add("in"); else zoom.title.classList.remove("in");
  }

  /* =========================================================
     CHAPTERS — asymmetric editorial galleries
     ========================================================= */
  function galleryItem(p, gIndex, i, total, chTitle) {
    var fig = el("figure", "g-item");
    fig.setAttribute("role", "button"); fig.setAttribute("tabindex", "0");
    fig.setAttribute("aria-label", "View photograph " + (i + 1) + " of " + total + ", " + chTitle);
    fig.dataset.index = gIndex;
    fig.style.setProperty("--ar", (p.w / p.h).toFixed(4));
    var inner = el("div", "g-inner");
    inner.appendChild(lqImg(p));
    var pic = buildPicture(p.id, { alt: chTitle + " — photograph " + (i + 1), sizes: "(min-width:900px) 62vw, 100vw", ioLazy: true, maxW: 1600 });
    inner.appendChild(pic.pic);
    inner.appendChild(el("div", "expand", '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 15v5h-5M15 4h5v5M9 20H4v-5"/></svg>'));
    fig.appendChild(inner);
    var open = function () { openLightbox(gIndex); };
    fig.addEventListener("click", open);
    fig.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    return fig;
  }

  function buildChapters() {
    var root = $("#chaptersRoot"), g = 0;
    D.chapters.forEach(function (ch) {
      var sec = el("section", "chapter"); sec.id = ch.id; sec.setAttribute("aria-label", ch.title);
      var head = el("div", "ch-head");
      head.innerHTML = '<span class="ch-num" aria-hidden="true">' + ch.num + '</span>' +
        '<h2 class="ch-title">' + ch.title + '</h2><p class="ch-line">' + ch.line + '</p>';
      sec.appendChild(head);
      var wrap = el("div", "ch-gallery-wrap");
      var pin = el("div", "ch-gallery");
      var track = el("div", "ch-track");
      ch.photos.forEach(function (p, i) {
        p._chapter = ch.title; p._n = i + 1; p._total = ch.photos.length; byId[p.id] = flat.length; flat.push(p);
        track.appendChild(galleryItem(p, g, i, ch.photos.length, ch.title)); g++;
      });
      pin.appendChild(track);
      var prog = el("div", "ch-prog", '<div class="rail"><div class="fill"></div></div><div class="count"></div>');
      pin.appendChild(prog);
      wrap.appendChild(pin);
      sec.appendChild(wrap); root.appendChild(sec);
      chapterEls.push({ el: sec, wrap: wrap, track: track, fill: $(".fill", prog), count: $(".count", prog), total: ch.photos.length, mode: "", secTop: 0, distance: 0 });
    });
  }

  /* chapter index */
  function buildIndex() {
    var list = $("#indexList");
    D.chapters.forEach(function (ch) {
      var a = el("a", "idx-row reveal"); a.href = "#" + ch.id;
      a.innerHTML = '<span class="n">' + ch.num + '</span><span class="t">' + ch.title + '</span><span class="c">' + ch.photos.length + ' Frames</span>';
      var pic = buildPicture(ch.cover.id, { alt: "", sizes: "220px", cls: "thumb", maxW: 512 });
      pic.img.classList.add("thumb"); a.appendChild(pic.img);
      list.appendChild(a);
    });
  }

  /* static content */
  function fillStatic() {
    splitWords($("#statementText"), D.statement);
    var ap = buildPicture(D.about.image.id, { alt: "Abiad Mahesar — on the shore at last light", sizes: "(min-width:900px) 40vw, 90vw", ioLazy: true, maxW: 1280 });
    $("#aboutImg").appendChild(ap.pic);
    splitWords($("#aboutHead"), D.about.head);
    D.about.body.forEach(function (t) { $("#aboutBody").appendChild(el("p", "reveal", t)); });
    var cp = buildPicture(D.contact.image.id, { alt: "", sizes: "100vw", ioLazy: true, maxW: 1600 }); $("#contactBg").appendChild(cp.pic);
    splitWords($("#contactHead"), "Let's document something together.");
    $("#contactLine").textContent = D.contact.line;
    var mail = $("#contactEmail"); mail.textContent = D.contact.email; mail.href = "mailto:" + D.contact.email;
    var soc = $("#socials");
    soc.appendChild(iconLink("mail", "Email", "mailto:" + D.contact.email));
    if (D.contact.instagram) soc.appendChild(iconLink("ig", D.contact.instagram, "https://instagram.com/" + D.contact.instagram.replace(/^@/, "")));
    if (D.contact.location) { var l = iconLink("pin", D.contact.location, null); l.style.cursor = "default"; soc.appendChild(l); }
    $("#year").textContent = new Date().getFullYear();
  }
  function iconLink(kind, label, href) {
    var svg = kind === "mail" ? '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
      : kind === "ig" ? '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M12 21s7-6.6 7-12a7 7 0 10-14 0c0 5.4 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>';
    var a = el("a", null, svg + "<span>" + label + "</span>");
    if (href) { a.href = href; if (href.indexOf("http") === 0) { a.target = "_blank"; a.rel = "noopener"; } }
    return a;
  }

  /* =========================================================
     LIGHTBOX (deep-linkable, focus-trapped)
     ========================================================= */
  var lb = $("#lb"), lbImg = $("#lbImg"), lbMeta = $("#lbMeta"), lbIndex = 0, lastFocus = null;
  function lbFocusables() { return [$("#lbPrev"), $("#lbNext"), $("#lbClose")]; }
  function showLb() {
    var p = flat[lbIndex]; lbImg.classList.remove("loaded");
    lbImg.alt = p._chapter + " — photograph " + p._n;
    var big = purl(p.id, 2400, "webp");
    var img = new Image();
    img.onload = function () { lbImg.src = big; lbImg.classList.add("loaded"); };
    img.src = big; if (img.complete) { lbImg.src = big; lbImg.classList.add("loaded"); }
    lbMeta.textContent = p._chapter + "  ·  " + pad(p._n) + " / " + pad(p._total);
  }
  function openLightbox(i, updateHist) {
    lbIndex = i; lastFocus = document.activeElement; showLb();
    lb.classList.add("open"); document.body.style.overflow = "hidden";
    if (updateHist !== false) history.pushState({ p: flat[i].id }, "", "#p-" + flat[i].id);
    $("#lbClose").focus();
  }
  function closeLightbox(fromPop) {
    if (!lb.classList.contains("open")) return;
    lb.classList.remove("open"); document.body.style.overflow = "";
    if (lastFocus) try { lastFocus.focus(); } catch (e) { }
    if (!fromPop && /^#p-/.test(location.hash)) history.back();
  }
  function step(d) { lbIndex = (lbIndex + d + flat.length) % flat.length; showLb(); history.replaceState({ p: flat[lbIndex].id }, "", "#p-" + flat[lbIndex].id); }
  $("#lbClose").addEventListener("click", function () { closeLightbox(); });
  $("#lbPrev").addEventListener("click", function () { step(-1); });
  $("#lbNext").addEventListener("click", function () { step(1); });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("stage")) closeLightbox(); });
  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "Tab") { // focus trap
      var f = lbFocusables(), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  var tx0 = null;
  lb.addEventListener("touchstart", function (e) { tx0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) { if (tx0 == null) return; var dx = e.changedTouches[0].clientX - tx0; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); tx0 = null; });
  window.addEventListener("popstate", function () {
    var m = /^#p-(.+)$/.exec(location.hash);
    if (m && byId.hasOwnProperty(m[1])) { openLightbox(byId[m[1]], false); }
    else closeLightbox(true);
  });

  /* nav */
  var nav = $("#nav"), lastY = 0;
  function updateNav(y) {
    nav.classList.toggle("scrolled", y > 40);
    if (y > lastY && y > 500 && !document.body.classList.contains("menu-open")) nav.classList.add("hide"); else nav.classList.remove("hide");
    lastY = y;
  }
  function setupMenu() {
    var btn = $("#menuBtn"), menu = $("#mobileMenu");
    btn.addEventListener("click", function () { var o = document.body.classList.toggle("menu-open"); btn.setAttribute("aria-expanded", o ? "true" : "false"); });
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { document.body.classList.remove("menu-open"); btn.setAttribute("aria-expanded", "false"); }); });
  }

  /* reveal */
  function setupReveal() {
    var ro = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); ro.unobserve(en.target); } }); }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal, .reveal-words").forEach(function (e) { if (e.closest("#hero")) return; ro.observe(e); });
  }

  /* magnetic email */
  function setupMagnetic() {
    if (window.matchMedia("(hover: none)").matches) return;
    var m = $("#contactEmail");
    m.addEventListener("mousemove", function (e) { var r = m.getBoundingClientRect(); m.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.22) + "px," + ((e.clientY - r.top - r.height / 2) * 0.32) + "px)"; });
    m.addEventListener("mouseleave", function () { m.style.transform = ""; });
  }

  /* =========================================================
     LAYOUT + SCROLL
     ========================================================= */
  function measure() {
    var y = window.pageYOffset;
    chapterEls.forEach(function (c) { c.secTop = c.wrap.getBoundingClientRect().top + y; });
  }
  function layoutGalleries() {
    var desktop = innerWidth >= 900 && !reduce, vh = innerHeight;
    chapterEls.forEach(function (c) {
      if (desktop) {
        c.mode = "desk";
        c.track.style.transform = "translate3d(0,0,0)";
        c.distance = Math.max(0, c.track.scrollWidth - innerWidth);
        c.wrap.style.height = (vh + c.distance) + "px";
      } else {
        c.mode = "mob"; c.distance = 0; c.wrap.style.height = ""; c.track.style.transform = "";
      }
    });
  }
  var ticking = false;
  function render() {
    var y = window.pageYOffset, vh = window.innerHeight;
    var doc = document.documentElement.scrollHeight - vh;
    var prog = $("#pageProg"); if (prog) prog.style.transform = "scaleX(" + (doc > 0 ? clamp(y / doc, 0, 1) : 0) + ")";
    updateZoom(y, vh);
    for (var k = 0; k < chapterEls.length; k++) {
      var c = chapterEls[k];
      if (c.mode !== "desk" || c.distance <= 0) continue;
      var tx = clamp(y - c.secTop, 0, c.distance);
      c.track.style.transform = "translate3d(" + (-tx) + "px,0,0)";
      var pr = tx / c.distance; c.fill.style.width = (pr * 100) + "%";
      var idx = Math.min(c.total, Math.max(1, Math.round(pr * (c.total - 1)) + 1));
      c.count.textContent = pad(idx) + " / " + pad(c.total);
    }
    updateNav(y);
  }
  function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(function () { render(); ticking = false; }); }
  function layout() { if (!innerWidth || !innerHeight) return; if (zoom) zoom.sec.classList.toggle("static", heroStatic()); layoutGalleries(); measure(); render(); }

  function init() {
    initShader(); buildZoom(); fillStatic(); buildIndex(); buildChapters();
    setupMenu(); setupReveal(); setupMagnetic(); layout();
    window.addEventListener("scroll", onScroll, { passive: true });
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
    window.addEventListener("load", function () { setTimeout(layout, 80); });
    // deep link to a photo
    var m = /^#p-(.+)$/.exec(location.hash);
    if (m && byId.hasOwnProperty(m[1])) setTimeout(function () { openLightbox(byId[m[1]], false); }, 120);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
