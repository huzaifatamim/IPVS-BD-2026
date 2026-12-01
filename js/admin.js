(function () {
  'use strict';

  /* ===== Credentials (SHA-256 of "ipvsbd:" + password) ===== */
  var ADMIN_USER = 'ipvsadmin';
  var ADMIN_HASH = 'b71f918fec16dc5907ceb6a1e8f43281577d6c8d19238a183991ab8ae9983179';

  /* ---- tiny SHA-256 (works on file:// and http) ---- */
  function sha256(str) {
    function rr(n, x) { return (x >>> n) | (x << (32 - n)); }
    var K = [], P = [], i, j, c = 0;
    for (i = 2; c < 64; i++) { var ok = true; for (j = 0; j < P.length; j++) if (i % P[j] === 0) { ok = false; break; }
      if (ok) { P.push(i); K[c] = (Math.pow(i, 1 / 3) * 4294967296) | 0; c++; } }
    var H = [], pc = 0;
    for (i = 2; pc < 8; i++) { var ok2 = true; for (j = 2; j * j <= i; j++) if (i % j === 0) { ok2 = false; break; }
      if (ok2) { H[pc++] = (Math.pow(i, 0.5) * 4294967296) | 0; } }
    var bytes = unescape(encodeURIComponent(str)), l = bytes.length, w = [];
    for (i = 0; i < l; i++) w[i >> 2] |= bytes.charCodeAt(i) << (24 - (i % 4) * 8);
    w[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    w[(((l + 8) >> 6) << 4) + 15] = l * 8;
    for (var o = 0; o < w.length; o += 16) {
      var a = H.slice(0), t = [];
      for (i = 0; i < 64; i++) {
        if (i < 16) t[i] = w[o + i] | 0;
        else { var s0 = rr(7, t[i - 15]) ^ rr(18, t[i - 15]) ^ (t[i - 15] >>> 3), s1 = rr(17, t[i - 2]) ^ rr(19, t[i - 2]) ^ (t[i - 2] >>> 10);
          t[i] = (t[i - 16] + s0 + t[i - 7] + s1) | 0; }
        var S1 = rr(6, a[4]) ^ rr(11, a[4]) ^ rr(25, a[4]), ch = (a[4] & a[5]) ^ (~a[4] & a[6]);
        var t1 = (a[7] + S1 + ch + K[i] + t[i]) | 0, S0 = rr(2, a[0]) ^ rr(13, a[0]) ^ rr(22, a[0]);
        var mj = (a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]), t2 = (S0 + mj) | 0;
        a = [(t1 + t2) | 0, a[0], a[1], a[2], (a[3] + t1) | 0, a[4], a[5], a[6]];
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + a[i]) | 0;
    }
    return H.map(function (h) { return ('00000000' + (h >>> 0).toString(16)).slice(-8); }).join('');
  }

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2800); }

  /* ===== Login ===== */
  function showDash() { $('loginScreen').hidden = true; $('dash').hidden = false; init(); }
  if (sessionStorage.getItem('ipvs_admin') === '1') showDash();
  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var u = $('lUser').value.trim(), p = $('lPass').value;
    if (u === ADMIN_USER && sha256('ipvsbd:' + p) === ADMIN_HASH) { sessionStorage.setItem('ipvs_admin', '1'); showDash(); }
    else { $('lErr').textContent = 'Incorrect username or password.'; $('lPass').value = ''; }
  });
  $('logoutBtn').addEventListener('click', function () {
    if (dirty && !confirm('You have unsaved changes. Log out anyway?')) return;
    sessionStorage.removeItem('ipvs_admin'); location.reload();
  });

  /* ===== Data ===== */
  var DATA, dirty = false, tab = 'home';
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadData() {
    var d = clone(window.DEFAULT_CONTENT);
    try { var s = JSON.parse(localStorage.getItem('ipvs_content') || 'null'); if (s && (s.updated || 0) > (d.updated || 0)) d = s; } catch (e) {}
    return d;
  }
  function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a && a[k]; }, o); }
  function setPath(o, p, v) { var k = p.split('.'), last = k.pop(); var t = k.reduce(function (a, x) { return a[x]; }, o); t[last] = v; }
  function setDirty(v) { dirty = v; var s = $('stateTxt'); s.textContent = v ? '● Unsaved changes' : 'All changes saved'; s.className = 'state' + (v ? ' dirty' : ''); }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  function save() {
    DATA.updated = Date.now();
    try { localStorage.setItem('ipvs_content', JSON.stringify(DATA)); setDirty(false); toast('Saved ✔ (visible on this browser)'); return true; }
    catch (e) { toast('Storage full — use smaller/fewer uploaded photos, or paste image links.'); return false; }
  }
  function publish() {
    DATA.updated = Date.now();
    try { localStorage.setItem('ipvs_content', JSON.stringify(DATA)); } catch (e) {}
    setDirty(false);
    var txt = '/* IPVS Bangladesh Chapter — website content (exported ' + new Date().toISOString() + ') */\nwindow.DEFAULT_CONTENT = ' + JSON.stringify(DATA, null, 2) + ';\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' }));
    a.download = 'content.js'; document.body.appendChild(a); a.click(); a.remove();
    toast('content.js downloaded — upload it to the website\'s js/ folder');
  }

  /* ===== Schema ===== */
  var T = 'text', TA = 'textarea', IMG = 'image', URL_ = 'url';
  var SECTIONS = [
    { id: 'home', label: '🏠 Dashboard' },
    { id: 'settings', label: '⚙️ Site & Contact', blocks: [
      { type: 'object', path: 'settings', title: 'Contact details & links', fields: [
        ['email', 'Email address', T], ['phone', 'Phone', T], ['address', 'Address', T],
        ['memberFormUrl', 'Become a Member — Google Form link', URL_], ['facebookUrl', 'Facebook page link', URL_]] },
      { type: 'object', path: 'settings', title: 'Branding & footer', fields: [
        ['siteName', 'Site name', T], ['tagline', 'Tagline', T], ['designCredit', 'Footer credit text', T]] },
      { type: 'object', path: 'settings', title: 'Membership banner (above Programs)', fields: [
        ['ctaTitle', 'Heading', T], ['ctaText', 'Text', TA]] }] },
    { id: 'slides', label: '🖼️ Banner Slides', blocks: [
      { type: 'list', path: 'slides', title: 'Slide', itemTitle: 'title', max: 8, fields: [
        ['image', 'Slide photo', IMG], ['eyebrow', 'Small label (optional)', T], ['title', 'Heading', T], ['text', 'Text', TA],
        ['btnText', 'Button text (leave empty to hide)', T], ['btnLink', 'Button link (e.g. #events or https://…)', URL_]],
        blank: { image: '', eyebrow: '', title: 'New slide', text: '', btnText: '', btnLink: '#' } }] },
    { id: 'about', label: '📖 About Us', blocks: [
      { type: 'object', path: 'about', title: 'Who we are', fields: [
        ['title', 'Heading', T], ['p1', 'Paragraph 1', TA], ['p2', 'Paragraph 2', TA], ['image', 'Photo', IMG],
        ['btnText', 'Button text', T], ['btnLink', 'Button link', URL_]] }] },
    { id: 'stats', label: '📊 Statistics', blocks: [
      { type: 'object', path: '', title: 'Intro line', fields: [['statsIntro', 'Text under heading', T]] },
      { type: 'list', path: 'stats', title: 'Statistic', itemTitle: 'num', fields: [['num', 'Number (e.g. 8,268 or 70%)', T], ['text', 'Description', TA]], blank: { num: '0', text: '' } }] },
    { id: 'news', label: '📰 News', blocks: [
      { type: 'list', path: 'news', title: 'News item', itemTitle: 'title', fields: [
        ['image', 'Photo', IMG], ['source', 'Source (e.g. Prothom Alo)', T], ['date', 'Date text', T], ['title', 'Headline', T], ['text', 'Short summary', TA], ['link', 'Article link', URL_]],
        blank: { image: '', source: '', date: '', title: 'New headline', text: '', link: '' } }] },
    { id: 'programs', label: '🎯 Programs', blocks: [
      { type: 'list', path: 'programs', title: 'Program', itemTitle: 'title', fields: [['image', 'Photo', IMG], ['title', 'Title', T], ['text', 'Description', TA]], blank: { image: '', title: 'New program', text: '' } }] },
    { id: 'events', label: '📅 Events', blocks: [
      { type: 'list', path: 'events.upcoming', title: 'Upcoming event', itemTitle: 'title', heading: 'Upcoming events', fields: [['day', 'Day (e.g. 04)', T], ['month', 'Month (e.g. Oct)', T], ['title', 'Title', TA], ['text', 'Extra detail (optional)', T]], blank: { day: '', month: '', title: 'New event', text: '' } },
      { type: 'list', path: 'events.past', title: 'Past event', itemTitle: 'title', heading: 'Past events', fields: [['day', 'Day', T], ['month', 'Month', T], ['title', 'Title', TA], ['text', 'Extra detail (optional)', T]], blank: { day: '', month: '', title: 'Past event', text: '' } }] },
    { id: 'gallery', label: '📷 Photo Gallery', blocks: [
      { type: 'list', path: 'gallery', title: 'Photo', itemTitle: 'alt', fields: [['image', 'Photo', IMG], ['alt', 'Caption / description', T]], blank: { image: '', alt: 'New photo' } }] },
    { id: 'videos', label: '🎬 Videos', blocks: [
      { type: 'list', path: 'videos', title: 'Video', itemTitle: 'title', fields: [['title', 'Title', T], ['url', 'YouTube link', URL_]], blank: { title: 'New video', url: '' },
        note: 'Paste any YouTube link (e.g. https://www.youtube.com/watch?v=…). The Video section appears on the website only when at least one valid video is added.' }] }
  ];

  /* ===== Rendering ===== */
  function fieldHtml(path, f, val) {
    var key = f[0], label = f[1], type = f[2], id = path + '|' + key;
    if (type === IMG) {
      return '<div class="imgfld"><div class="pv"><img src="' + esc(val) + '" alt="" onerror="this.style.opacity=.2"></div><div class="ctl">' + esc(label) +
        '<input type="text" data-path="' + esc(path) + '" data-key="' + key + '" value="' + esc(val) + '" placeholder="Image link or upload →">' +
        '<div class="row"><label class="btn sm">⬆ Upload photo<input type="file" accept="image/*" hidden data-upload="' + esc(path) + '|' + key + '"></label></div>' +
        '<small>Uploaded photos are auto-resized.</small></div></div>';
    }
    var tag = type === TA ? '<textarea data-path="' + esc(path) + '" data-key="' + key + '">' + esc(val) + '</textarea>'
      : '<input type="' + (type === URL_ ? 'text' : 'text') + '" data-path="' + esc(path) + '" data-key="' + key + '" value="' + esc(val) + '">';
    return '<label class="fld">' + esc(label) + tag + '</label>';
  }
  function objFields(path, fields) {
    var o = path ? getPath(DATA, path) : DATA;
    var h = fields.map(function (f) { return fieldHtml(path, f, o[f[0]] == null ? '' : o[f[0]]); }).join('');
    return '<div class="grid2">' + h + '</div>';
  }

  function renderPanel() {
    var sec = SECTIONS.filter(function (s) { return s.id === tab; })[0];
    $('panelTitle').textContent = sec.label.replace(/^\S+\s/, '');
    var p = $('panel'); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
    if (tab === 'home') return renderHome();
    var html = '';
    sec.blocks.forEach(function (b, bi) {
      if (b.type === 'object') {
        html += '<div class="card"><h3>' + esc(b.title) + '</h3>' + objFields(b.path, b.fields) + '</div>';
      } else {
        var list = getPath(DATA, b.path) || [];
        if (b.heading) html += '<h3 style="margin:8px 0 12px">' + esc(b.heading) + '</h3>';
        if (b.note) html += '<p class="hint">' + esc(b.note) + '</p>';
        list.forEach(function (it, i) {
          var ip = b.path + '.' + i;
          html += '<div class="card"><div class="item-head"><span class="num">' + (i + 1) + '</span><strong>' + esc(it[b.itemTitle] || b.title) + '</strong>' +
            '<button class="btn sm" data-act="up" data-b="' + bi + '" data-i="' + i + '" title="Move up">↑</button>' +
            '<button class="btn sm" data-act="down" data-b="' + bi + '" data-i="' + i + '" title="Move down">↓</button>' +
            '<button class="btn sm danger" data-act="del" data-b="' + bi + '" data-i="' + i + '">Delete</button></div>' +
            objFields(ip, b.fields) + '</div>';
        });
        if (!list.length) html += '<p class="hint">Nothing here yet.</p>';
        html += '<button class="btn primary" data-act="add" data-b="' + bi + '">＋ Add ' + esc(b.title.toLowerCase()) + '</button><div style="height:22px"></div>';
      }
    });
    p.innerHTML = html;
  }

  function renderHome() {
    var cnt = function (p) { return (getPath(DATA, p) || []).length; };
    var tiles = [['slides', 'Banner slides', cnt('slides')], ['news', 'News items', cnt('news')], ['programs', 'Programs', cnt('programs')],
      ['events', 'Events', cnt('events.upcoming') + cnt('events.past')], ['gallery', 'Gallery photos', cnt('gallery')], ['videos', 'Videos', cnt('videos')]];
    $('panel').innerHTML =
      '<div class="dash-grid">' + tiles.map(function (t) { return '<button class="tile" data-go="' + t[0] + '"><b>' + t[2] + '</b>' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="card"><h3>How to make your changes live for everyone</h3>' +
      '<ol class="steps"><li>Edit anything using the menu on the left, then click <b>Save changes</b> (you will see it instantly on this browser).</li>' +
      '<li>Click <b>Publish → download content.js</b> below.</li>' +
      '<li>Upload that file to your website hosting, into the <code>js/</code> folder, replacing the old <code>content.js</code>.</li></ol>' +
      '<p class="hint">Visitors see the new content after step 3. Photos you upload here are embedded inside content.js, so no separate image upload is needed.</p>' +
      '<div class="row"><button class="btn primary" data-act="publish">⬇ Publish → download content.js</button>' +
      '<button class="btn danger" data-act="reset">Reset to original content</button></div></div>';
  }

  /* ===== Events ===== */
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el.dataset || el.dataset.key === undefined) return;
    var path = el.dataset.path, key = el.dataset.key, obj = path ? getPath(DATA, path) : DATA;
    obj[key] = el.value; setDirty(true);
    if (el.closest('.imgfld')) { var im = el.closest('.imgfld').querySelector('.pv img'); im.style.opacity = 1; im.src = el.value; }
    var head = el.closest('.card') && el.closest('.card').querySelector('.item-head strong');
    if (head && (key === 'title' || key === 'alt' || key === 'num')) head.textContent = el.value;
  });

  function compress(file, cb, hd) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = hd ? 2400 : 1600, s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        var cx = c.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
        cx.drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', hd ? 0.92 : 0.85));
      };
      img.onerror = function () { toast('Could not read that image.'); };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.dataset || !el.dataset.upload || !el.files[0]) return;
    var parts = el.dataset.upload.split('|'), path = parts[0], key = parts[1];
    compress(el.files[0], function (url) {
      getPath(DATA, path)[key] = url; setDirty(true);
      var box = el.closest('.imgfld'); box.querySelector('.pv img').style.opacity = 1; box.querySelector('.pv img').src = url;
      box.querySelector('input[type=text]').value = '(uploaded photo)';
      toast('Photo added — remember to Save');
    }, /^slides\./.test(path));
  });

  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-go]'); if (go) { switchTab(go.dataset.go); return; }
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.dataset.act;
    if (act === 'publish') return publish();
    if (act === 'reset') {
      if (confirm('Discard ALL edits made in this browser and go back to the original content?')) { localStorage.removeItem('ipvs_content'); DATA = clone(window.DEFAULT_CONTENT); setDirty(false); renderPanel(); toast('Reset done'); }
      return;
    }
    var sec = SECTIONS.filter(function (s) { return s.id === tab; })[0], blk = sec.blocks[+b.dataset.b];
    var list = getPath(DATA, blk.path), i = +b.dataset.i;
    if (act === 'add') { list.push(clone(blk.blank)); }
    else if (act === 'del') { if (!confirm('Delete this item?')) return; list.splice(i, 1); }
    else if (act === 'up' && i > 0) { list.splice(i - 1, 0, list.splice(i, 1)[0]); }
    else if (act === 'down' && i < list.length - 1) { list.splice(i + 1, 0, list.splice(i, 1)[0]); }
    else return;
    setDirty(true); renderPanel();
    if (act === 'add') window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  });

  function switchTab(id) {
    tab = id;
    [].forEach.call($('tabs').children, function (b) { b.classList.toggle('on', b.dataset.id === id); });
    $('side').classList.remove('open'); renderPanel(); window.scrollTo(0, 0);
  }

  var started = false;
  function init() {
    if (started) return; started = true;
    DATA = loadData();
    $('tabs').innerHTML = SECTIONS.map(function (s) { return '<button data-id="' + s.id + '">' + s.label + '</button>'; }).join('');
    $('tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) switchTab(b.dataset.id); });
    $('saveBtn').addEventListener('click', save);
    $('menuBtn').addEventListener('click', function () { $('side').classList.toggle('open'); });
    document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 's' && !$('dash').hidden) { e.preventDefault(); save(); } });
    setDirty(false); switchTab('home');
  }
})();
