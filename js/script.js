(function () {
  'use strict';

  /* ---------- Load content (local admin edits win only if newer) ---------- */
  var C = window.DEFAULT_CONTENT || {};
  try {
    var saved = JSON.parse(localStorage.getItem('ipvs_content') || 'null');
    if (saved && (saved.updated || 0) > (C.updated || 0)) C = saved;
  } catch (e) {}

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) {
    u = String(u || '').trim();
    return /^(https?:\/\/|mailto:|tel:|#|images\/|data:image\/)/i.test(u) ? u : '#';
  }
  function $(id) { return document.getElementById(id); }
  var S = C.settings || {};

  /* ---------- Simple bindings ---------- */
  document.querySelectorAll('[data-bind]').forEach(function (el) { el.textContent = S[el.getAttribute('data-bind')] || ''; });
  document.querySelectorAll('[data-member-link]').forEach(function (a) { a.href = safeUrl(S.memberFormUrl); });
  document.querySelectorAll('[data-fb-link]').forEach(function (a) { a.href = safeUrl(S.facebookUrl); });
  document.querySelectorAll('[data-email-link]').forEach(function (a) { a.href = 'mailto:' + S.email; a.textContent = S.email; });
  document.querySelectorAll('[data-phone-link]').forEach(function (a) { a.href = 'tel:' + String(S.phone || '').replace(/[^\d+]/g, ''); a.textContent = S.phone; });
  $('year').textContent = new Date().getFullYear();

  /* ---------- Slides ---------- */
  var slides = C.slides || [];
  $('slides').innerHTML = slides.map(function (s, i) {
    var isExt = /^https?:/i.test(s.btnLink || '');
    return '<div class="slide' + (i === 0 ? ' is-active' : '') + '">' +
      '<div class="photo"><img src="' + esc(s.image) + '" alt="' + esc(s.title) + '"></div><div class="slide-scrim"></div>' +
      '<div class="slide-copy">' +
      (s.eyebrow ? '<span class="eyebrow">' + esc(s.eyebrow) + '</span>' : '') +
      '<h1>' + esc(s.title) + '</h1><p>' + esc(s.text) + '</p>' +
      (s.btnText ? '<a class="btn btn--ghost" href="' + esc(safeUrl(s.btnLink)) + '"' + (isExt ? ' target="_blank" rel="noopener"' : '') + '>' + esc(s.btnText) + '</a>' : '') +
      '</div></div>';
  }).join('');

  var slideEls = [].slice.call(document.querySelectorAll('.slide'));
  var dotsWrap = $('dots'), cur = 0, timer;
  slideEls.forEach(function (_, i) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Go to slide ' + (i + 1));
    b.addEventListener('click', function () { go(i); }); dotsWrap.appendChild(b);
  });
  var dots = [].slice.call(dotsWrap.children);
  function render() {
    slideEls.forEach(function (s, i) { s.classList.toggle('is-active', i === cur); });
    dots.forEach(function (d, i) { d.classList.toggle('is-active', i === cur); });
  }
  function go(i) { if (!slideEls.length) return; cur = (i + slideEls.length) % slideEls.length; render(); restart(); }
  function restart() { clearInterval(timer); if (slideEls.length > 1) timer = setInterval(function () { go(cur + 1); }, 6500); }
  $('prevBtn').addEventListener('click', function () { go(cur - 1); });
  $('nextBtn').addEventListener('click', function () { go(cur + 1); });
  if (slideEls.length < 2) { $('prevBtn').style.display = $('nextBtn').style.display = dotsWrap.style.display = 'none'; }
  render(); restart();

  /* ---------- About ---------- */
  var A = C.about || {};
  $('aboutBox').innerHTML =
    '<div class="reveal"><span class="kicker">About us</span><h2>' + esc(A.title) + '</h2><p>' + esc(A.p1) + '</p><p>' + esc(A.p2) + '</p>' +
    (A.btnText ? '<a class="btn btn--solid" href="' + esc(safeUrl(A.btnLink)) + '">' + esc(A.btnText) + '</a>' : '') + '</div>' +
    '<div class="photo intro-photo reveal reveal--right"><img src="' + esc(A.image) + '" alt="' + esc(A.title) + '"></div>';

  /* ---------- Stats ---------- */
  $('statsIntro').textContent = C.statsIntro || '';
  $('stats').innerHTML = (C.stats || []).map(function (s) {
    return '<div class="stat reveal"><span class="num" data-count="' + esc(s.num) + '">' + esc(s.num) + '</span><p>' + esc(s.text) + '</p></div>';
  }).join('');

  function animateCount(el) {
    var raw = el.getAttribute('data-count'), m = raw.match(/^(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!m) return;
    var hasComma = m[1].indexOf(',') > -1, dec = (m[1].split('.')[1] || '').length;
    var target = parseFloat(m[1].replace(/,/g, '')), suffix = m[2], start = null, dur = 1600;
    function fmt(v) {
      var t = v.toFixed(dec);
      return (hasComma ? Number(t).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : t) + suffix;
    }
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e);
      if (p < 1) requestAnimationFrame(step); else el.textContent = raw;
    }
    requestAnimationFrame(step);
  }

  /* ---------- News ---------- */
  $('newsList').innerHTML = (C.news || []).map(function (n) {
    var l = esc(safeUrl(n.link));
    return '<article class="card reveal"><a class="photo" href="' + l + '" target="_blank" rel="noopener"><img src="' + esc(n.image) + '" alt="' + esc(n.title) + '" loading="lazy"></a>' +
      '<div class="card-body"><span class="card-date">' + esc(n.source) + (n.date ? ' · ' + esc(n.date) : '') + '</span>' +
      '<h3><a href="' + l + '" target="_blank" rel="noopener">' + esc(n.title) + '</a></h3><p>' + esc(n.text) + '</p>' +
      '<a class="card-link" href="' + l + '" target="_blank" rel="noopener">Read more →</a></div></article>';
  }).join('');

  /* ---------- Programs ---------- */
  $('programList').innerHTML = (C.programs || []).map(function (p) {
    return '<article class="card reveal"><div class="photo"><img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" loading="lazy"></div>' +
      '<div class="card-body"><h3>' + esc(p.title) + '</h3><p>' + esc(p.text) + '</p></div></article>';
  }).join('');

  /* ---------- Events ---------- */
  function events(list) {
    return (list || []).map(function (e) {
      return '<div class="event-item"><div class="event-date"><span class="d">' + esc(e.day) + '</span><span class="m">' + esc(e.month) + '</span></div>' +
        '<div class="event-info"><h4>' + esc(e.title) + '</h4>' + (e.text ? '<p>' + esc(e.text) + '</p>' : '') + '</div></div>';
    }).join('') || '<p class="empty">Nothing to show yet.</p>';
  }
  $('upcomingList').innerHTML = events((C.events || {}).upcoming);
  $('pastList').innerHTML = events((C.events || {}).past);

  /* ---------- Gallery + lightbox ---------- */
  $('galleryList').innerHTML = (C.gallery || []).map(function (g) {
    return '<button type="button" class="photo g-item reveal" data-src="' + esc(g.image) + '" aria-label="Open photo"><img src="' + esc(g.image) + '" alt="' + esc(g.alt) + '" loading="lazy"></button>';
  }).join('');
  var lb = $('lightbox'), lbImg = lb.querySelector('img');
  function closeLb() { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); }
  document.querySelectorAll('.g-item').forEach(function (b) {
    b.addEventListener('click', function () { lbImg.src = b.getAttribute('data-src'); lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); });
  });
  lb.addEventListener('click', closeLb);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });

  /* ---------- Videos (YouTube link or ID) ---------- */
  function ytId(v) {
    v = String(v || '').trim();
    var m = v.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
    return /^[A-Za-z0-9_-]{11}$/.test(v) ? v : '';
  }
  var vids = (C.videos || []).filter(function (v) { return ytId(v.url); });
  if (!vids.length) { $('videoSec').style.display = 'none'; }
  $('videoList').innerHTML = vids.map(function (v) {
    return '<div class="reveal"><div class="video-frame"><iframe src="https://www.youtube.com/embed/' + ytId(v.url) + '" title="' + esc(v.title) + '" loading="lazy" allowfullscreen></iframe></div><p class="video-title">' + esc(v.title) + '</p></div>';
  }).join('');

  /* ---------- Contact ---------- */
  var fbSvg = '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.24 2.69.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"/></svg>';
  function cc(icon, label, html) { return '<div class="contact-card reveal"><div class="cc-icon">' + icon + '</div><h4>' + label + '</h4><p>' + html + '</p></div>'; }
  $('contactList').innerHTML =
    cc('✉', 'Email', '<a href="mailto:' + esc(S.email) + '">' + esc(S.email) + '</a>') +
    cc('☎', 'Phone', '<a href="tel:' + esc(String(S.phone || '').replace(/[^\d+]/g, '')) + '">' + esc(S.phone) + '</a>') +
    cc('⌖', 'Address', esc(S.address)) +
    cc(fbSvg, 'Facebook', '<a href="' + esc(safeUrl(S.facebookUrl)) + '" target="_blank" rel="noopener">Visit our page</a>');

  /* ---------- Mobile nav ---------- */
  var nav = $('nav'), tog = $('navToggle');
  tog.addEventListener('click', function () {
    var o = nav.classList.toggle('is-open'); tog.classList.toggle('is-open', o); tog.setAttribute('aria-expanded', o);
  });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { nav.classList.remove('is-open'); tog.classList.remove('is-open'); tog.setAttribute('aria-expanded', 'false'); });
  });

  /* ---------- Scroll effects ---------- */
  var header = $('siteHeader'), toTop = $('toTop'), bar = $('progressBar');
  function onScroll() {
    var y = window.scrollY || 0, h = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle('scrolled', y > 30);
    toTop.classList.toggle('is-visible', y > 500);
    bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  toTop.addEventListener('click', function () { scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- Reveal on scroll ---------- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, sib = el.parentNode.children, idx = [].indexOf.call(sib, el);
        el.style.transitionDelay = Math.min(idx, 6) * 90 + 'ms';
        el.classList.add('in');
        var n = el.querySelector && el.querySelector('[data-count]'); if (n) animateCount(n);
        io.unobserve(el);
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }
})();
