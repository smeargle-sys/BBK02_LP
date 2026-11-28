(function () {
  'use strict';

  /* ---------------- Config & state ---------------- */
  var DEFAULTS = {
    title: 'App Launcher',
    subtitle: '',
    logo: '',
    accent: '#4f46e5',
    theme: 'auto',
    openInNewTab: true,
    allowEdit: true,
    showClock: true,
    apps: []
  };
  var cfg = Object.assign({}, DEFAULTS, window.LP_CONFIG || {});
  var LS_APPS = 'lp.apps.v1';
  var LS_BACKUP = 'lp.apps.backup';
  var LS_THEME = 'lp.theme';
  var ALL = '__all__';
  var OTHER = 'Lainnya';

  var $ = function (s) { return document.querySelector(s); };
  var el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  // Viewer = halaman read-only untuk dibagikan (index.html)
  var VIEWER = document.body.getAttribute('data-mode') === 'viewer';

  // addEventListener yang aman bila elemen tidak ada di halaman ini
  function on(target, ev, fn) {
    var n = typeof target === 'string' ? $(target) : target;
    if (n) n.addEventListener(ev, fn);
  }

  var uid = function () { return Math.random().toString(36).slice(2, 10); };

  function normalize(a) {
    a = a || {};
    var out = {
      id: a.id || uid(),
      name: String(a.name || '').trim(),
      url: String(a.url || '').trim(),
      icon: String(a.icon || '').trim(),
      description: String(a.description || '').trim(),
      category: String(a.category || '').trim()
    };
    if (typeof a.newTab === 'boolean') out.newTab = a.newTab;
    return out;
  }

  function loadApps() {
    // Viewer selalu membaca config.js, bukan perubahan lokal di browser
    if (!VIEWER) try {
      var raw = localStorage.getItem(LS_APPS);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return { apps: arr.map(normalize), local: true };
      }
    } catch (e) { /* abaikan data rusak */ }
    return { apps: (cfg.apps || []).map(normalize), local: false };
  }

  var loaded = loadApps();
  var apps = loaded.apps;
  var state = { query: '', category: ALL, editing: false, local: loaded.local, editId: null };

  // Bentuk ringkas app (sama seperti yang ditulis ke config.js) untuk ekspor & perbandingan
  function cleanApps(list) {
    return (list || apps).map(function (a) {
      var o = { name: a.name, url: a.url };
      if (a.icon) o.icon = a.icon;
      if (a.description) o.description = a.description;
      if (a.category) o.category = a.category;
      if (typeof a.newTab === 'boolean' && a.newTab !== cfg.openInNewTab) o.newTab = a.newTab;
      return o;
    });
  }

  function differsFromConfig() {
    return JSON.stringify(cleanApps(apps)) !== JSON.stringify(cleanApps((cfg.apps || []).map(normalize)));
  }

  // Simpan ke browser hanya bila berbeda dari config.js; bila sama, ikuti config.js lagi
  function persist() {
    if (differsFromConfig()) {
      localStorage.setItem(LS_APPS, JSON.stringify(apps));
      state.local = true;
    } else {
      localStorage.removeItem(LS_APPS);
      state.local = false;
    }
  }
  if (state.local) persist();

  function readBackup() {
    try {
      var b = JSON.parse(localStorage.getItem(LS_BACKUP) || 'null');
      return b && Array.isArray(b.apps) ? b : null;
    } catch (e) { return null; }
  }

  /* ---------------- Helpers ---------------- */
  function safeUrl(u) {
    if (!u) return null;
    try {
      var p = new URL(u, location.href);
      if (/^(javascript|data|vbscript):$/i.test(p.protocol)) return null;
      return p.href;
    } catch (e) { return null; }
  }

  function hostOf(u) {
    try {
      var p = new URL(u, location.href);
      return p.host ? p.host + (p.pathname !== '/' ? p.pathname : '') : p.pathname;
    } catch (e) { return u; }
  }

  function isImage(s) {
    return /^(https?:\/\/|data:image\/|\/|\.\.?\/)/i.test(s) ||
      /\.(png|jpe?g|gif|svg|webp|ico|avif)(\?.*)?$/i.test(s);
  }

  function initials(name) {
    var w = String(name || '?').split(/\s+/).filter(Boolean);
    if (!w.length) return '?';
    var a = w[0][0] || '';
    var b = w[1] ? w[1][0] : (w[0][1] || '');
    return (a + b).toUpperCase();
  }

  function hue(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return h;
  }

  function iconEl(icon, name, url) {
    var box = el('div', 'ico');
    var fallback = function () {
      box.textContent = '';
      box.className = 'ico ico-initials';
      box.style.setProperty('--h', hue(name || '?'));
      box.textContent = initials(name);
    };
    var src = null;
    if (icon === 'favicon') {
      try { src = new URL('/favicon.ico', new URL(url, location.href)).href; } catch (e) { src = null; }
    } else if (icon && isImage(icon)) {
      src = icon;
    }
    if (src) {
      var img = new Image();
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.onerror = fallback;
      img.src = src;
      box.appendChild(img);
    } else if (icon && icon !== 'favicon') {
      box.textContent = icon;
    } else {
      fallback();
    }
    return box;
  }

  function svg(path, size) {
    var s = size || 16;
    var wrap = document.createElement('span');
    wrap.innerHTML = '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s +
      '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      path + '</svg>';
    return wrap.firstChild;
  }
  var ICON_ARROW = '<path d="M7 17 17 7M8 7h9v9"/>';
  var ICON_EDIT = '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>';
  var ICON_TRASH = '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>';

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function categories() {
    var seen = [];
    apps.forEach(function (a) { if (a.category && seen.indexOf(a.category) < 0) seen.push(a.category); });
    return seen;
  }

  /* ---------------- Header ---------------- */
  function renderHeader() {
    document.documentElement.style.setProperty('--accent', cfg.accent);
    document.title = VIEWER ? cfg.title : 'Kelola — ' + cfg.title;
    $('#title').textContent = cfg.title;
    $('#subtitle').textContent = cfg.subtitle;
    $('#subtitle').hidden = !cfg.subtitle;

    var logo = $('#brandLogo');
    logo.textContent = '';
    if (cfg.logo && isImage(cfg.logo)) {
      var img = new Image();
      img.alt = '';
      img.src = cfg.logo;
      logo.appendChild(img);
    } else {
      logo.textContent = cfg.logo || initials(cfg.title);
    }

    if ($('#editBtn')) $('#editBtn').hidden = !cfg.allowEdit;
    $('#foot').textContent = '© ' + new Date().getFullYear() + ' ' + cfg.title;
  }

  function tickClock() {
    var now = new Date();
    var h = now.getHours();
    var greet = h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
    $('#greet').textContent = greet + ' · ' + now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
    $('#time').textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }

  /* ---------------- Theme ---------------- */
  function applyTheme(t) {
    if (t === 'auto') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
  }
  on('#themeBtn', 'click', function () {
    var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(LS_THEME, next);
    applyTheme(next);
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if (!localStorage.getItem(LS_THEME) && cfg.theme === 'auto') applyTheme('auto');
  });

  /* ---------------- Chips ---------------- */
  function renderChips(cats) {
    var box = $('#chips');
    box.textContent = '';
    if (!cats.length) return;
    var make = function (value, label, count) {
      var b = el('button', 'chip', label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(state.category === value));
      b.appendChild(el('span', 'count', String(count)));
      b.addEventListener('click', function () { state.category = value; render(); });
      box.appendChild(b);
    };
    make(ALL, 'Semua', apps.length);
    cats.forEach(function (c) {
      make(c, c, apps.filter(function (a) { return a.category === c; }).length);
    });
    var uncategorized = apps.filter(function (a) { return !a.category; }).length;
    if (uncategorized) make(OTHER, OTHER, uncategorized);
  }

  /* ---------------- Cards ---------------- */
  function card(app) {
    var a = el('a', 'card');
    a.dataset.id = app.id;

    if (state.editing) {
      a.setAttribute('role', 'button');
      a.tabIndex = 0;
      a.draggable = true;
      a.addEventListener('click', function () { openDialog(app.id); });
      a.addEventListener('keydown', function (e) { if (e.key === 'Enter') openDialog(app.id); });
      bindDrag(a);
    } else {
      var href = safeUrl(app.url);
      if (href) {
        a.href = href;
        var nt = typeof app.newTab === 'boolean' ? app.newTab : cfg.openInNewTab;
        if (nt) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      }
      a.title = app.name + (app.description ? ' — ' + app.description : '');
    }

    a.appendChild(iconEl(app.icon, app.name, app.url));

    var body = el('div', 'card-body');
    body.appendChild(el('div', 'card-name', app.name));
    if (app.description) body.appendChild(el('div', 'card-desc', app.description));
    body.appendChild(el('div', 'card-host', hostOf(app.url)));
    a.appendChild(body);

    if (state.editing) {
      var actions = el('div', 'card-actions');
      var eb = el('button');
      eb.type = 'button';
      eb.title = 'Edit';
      eb.appendChild(svg(ICON_EDIT, 14));
      eb.addEventListener('click', function (e) { e.stopPropagation(); openDialog(app.id); });
      var db = el('button', 'del');
      db.type = 'button';
      db.title = 'Hapus';
      db.appendChild(svg(ICON_TRASH, 14));
      db.addEventListener('click', function (e) { e.stopPropagation(); removeApp(app.id); });
      actions.append(eb, db);
      a.appendChild(actions);
    } else {
      var arrow = svg(ICON_ARROW, 16);
      arrow.classList.add('arrow');
      a.appendChild(arrow);
    }
    return a;
  }

  function addCard() {
    var b = el('button', 'card card-add', '+ Tambah App');
    b.type = 'button';
    b.addEventListener('click', function () { openDialog(null); });
    return b;
  }

  /* ---------------- Render ---------------- */
  function matches(a) {
    var q = state.query.toLowerCase();
    if (state.category === OTHER && a.category) return false;
    if (state.category !== ALL && state.category !== OTHER && a.category !== state.category) return false;
    if (!q) return true;
    return [a.name, a.description, a.url, a.category].join(' ').toLowerCase().indexOf(q) >= 0;
  }

  function render() {
    var cats = categories();
    if (state.category !== ALL && state.category !== OTHER && cats.indexOf(state.category) < 0) state.category = ALL;
    renderChips(cats);

    var content = $('#content');
    content.textContent = '';
    content.classList.toggle('editing', state.editing);

    var list = apps.filter(matches);
    var empty = $('#empty');

    if (state.editing) {
      // Mode kelola: daftar datar agar mudah diurutkan
      var g = el('div', 'grid');
      list.forEach(function (a) { g.appendChild(card(a)); });
      g.appendChild(addCard());
      content.appendChild(g);
    } else if (state.category === ALL && cats.length) {
      var groups = cats.concat(apps.some(function (a) { return !a.category; }) ? [''] : []);
      groups.forEach(function (c) {
        var items = list.filter(function (a) { return a.category === c; });
        if (!items.length) return;
        var sec = el('section', 'group');
        var h = el('h2', 'group-title', c || OTHER);
        h.appendChild(el('span', 'count', String(items.length)));
        var grid = el('div', 'grid');
        items.forEach(function (a) { grid.appendChild(card(a)); });
        sec.append(h, grid);
        content.appendChild(sec);
      });
    } else {
      var grid2 = el('div', 'grid');
      list.forEach(function (a) { grid2.appendChild(card(a)); });
      content.appendChild(grid2);
    }

    var showEmpty = !list.length && !state.editing;
    empty.hidden = !showEmpty;
    if (showEmpty) {
      empty.textContent = apps.length
        ? 'Tidak ada aplikasi yang cocok dengan "' + state.query + '".'
        : 'Belum ada aplikasi. Tambahkan di config.js atau lewat tombol Kelola.';
    }

    if (VIEWER) return;
    $('#editbar').hidden = !state.editing;
    $('#unsynced').hidden = !state.local;
    var backup = readBackup();
    $('#backupNote').hidden = !backup;
    if (backup) {
      $('#backupText').textContent = 'Cadangan sebelum reset tersedia (' + backup.apps.length + ' app, ' +
        new Date(backup.at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) + ').';
    }
    $('#editBtn').classList.toggle('is-active', state.editing);
    $('#editBtn span').textContent = state.editing ? 'Selesai' : 'Kelola';
  }

  /* ---------------- Drag & drop reorder ---------------- */
  var dragId = null;
  function bindDrag(node) {
    node.addEventListener('dragstart', function (e) {
      dragId = node.dataset.id;
      node.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', dragId);
    });
    node.addEventListener('dragend', function () {
      node.classList.remove('dragging');
      dragId = null;
    });
    node.addEventListener('dragover', function (e) {
      if (!dragId || dragId === node.dataset.id) return;
      e.preventDefault();
      node.classList.add('drop-target');
    });
    node.addEventListener('dragleave', function () { node.classList.remove('drop-target'); });
    node.addEventListener('drop', function (e) {
      e.preventDefault();
      node.classList.remove('drop-target');
      var from = apps.findIndex(function (a) { return a.id === dragId; });
      var to = apps.findIndex(function (a) { return a.id === node.dataset.id; });
      if (from < 0 || to < 0 || from === to) return;
      var moved = apps.splice(from, 1)[0];
      apps.splice(to, 0, moved);
      persist();
      render();
    });
  }

  /* ---------------- Dialog ---------------- */
  var dlg = $('#dlg');
  var form = $('#form');

  function updatePreview() {
    var name = form.name.value.trim() || 'Nama App';
    var url = form.url.value.trim();
    var pv = $('#preview');
    pv.textContent = '';
    pv.appendChild(iconEl(form.icon.value.trim(), name, url));
    $('#pvName').textContent = name;
    $('#pvHost').textContent = url ? hostOf(url) : '—';
  }

  function openDialog(id) {
    var app = id ? apps.find(function (a) { return a.id === id; }) : null;
    state.editId = app ? app.id : null;
    $('#dlgTitle').textContent = app ? 'Edit App' : 'Tambah App';
    $('#deleteBtn').hidden = !app;
    $('#formError').hidden = true;

    form.name.value = app ? app.name : '';
    form.url.value = app ? app.url : '';
    form.icon.value = app ? app.icon : '';
    form.description.value = app ? app.description : '';
    form.category.value = app ? app.category : (state.category !== ALL && state.category !== OTHER ? state.category : '');
    form.newTab.checked = app && typeof app.newTab === 'boolean' ? app.newTab : cfg.openInNewTab;

    var dl = $('#catList');
    dl.textContent = '';
    categories().forEach(function (c) { var o = el('option'); o.value = c; dl.appendChild(o); });

    updatePreview();
    dlg.showModal();
    form.name.focus();
  }

  function closeDialog() { dlg.close(); }

  on(form, 'input', updatePreview);
  on('#useFavicon', 'click', function () { form.icon.value = 'favicon'; updatePreview(); });
  on('#dlgClose', 'click', closeDialog);
  on('#cancelBtn', 'click', closeDialog);
  on('#deleteBtn', 'click', function () {
    if (state.editId && removeApp(state.editId)) closeDialog();
  });

  on(form, 'submit', function (e) {
    e.preventDefault();
    var err = $('#formError');
    var name = form.name.value.trim();
    var url = form.url.value.trim();

    // Tambahkan https:// otomatis bila user mengetik domain saja
    if (url && !/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^[./]/.test(url) && /^[\w-]+(\.[\w-]+)+/.test(url)) {
      url = 'https://' + url;
    }

    if (!name) { err.textContent = 'Nama app wajib diisi.'; err.hidden = false; form.name.focus(); return; }
    if (!url || !safeUrl(url)) { err.textContent = 'URL tidak valid.'; err.hidden = false; form.url.focus(); return; }

    var data = normalize({
      id: state.editId || undefined,
      name: name,
      url: url,
      icon: form.icon.value,
      description: form.description.value,
      category: form.category.value,
      newTab: form.newTab.checked
    });

    if (state.editId) {
      var i = apps.findIndex(function (a) { return a.id === state.editId; });
      apps[i] = data;
      toast('"' + name + '" diperbarui');
    } else {
      apps.push(data);
      toast('"' + name + '" ditambahkan');
    }
    persist();
    closeDialog();
    render();
  });

  function removeApp(id) {
    var app = apps.find(function (a) { return a.id === id; });
    if (!app || !confirm('Hapus "' + app.name + '" dari daftar?')) return false;
    apps = apps.filter(function (a) { return a.id !== id; });
    persist();
    render();
    toast('"' + app.name + '" dihapus');
    return true;
  }

  /* ---------------- Import / Export ---------------- */
  function download(filename, text, type) {
    var blob = new Blob([text], { type: type });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
  }

  on('#addBtn', 'click', function () { openDialog(null); });

  function exportConfig() {
    var out = Object.assign({}, cfg, { apps: cleanApps() });
    var text =
      '/**\n * Konfigurasi Landing Page — diekspor ' + new Date().toLocaleString('id-ID') + '\n' +
      ' * Ganti file config.js di server dengan file ini.\n */\n' +
      'window.LP_CONFIG = ' + JSON.stringify(out, null, 2) + ';\n';
    download('config.js', text, 'text/javascript');
    toast('config.js diunduh');
  }
  on('#exportJsBtn', 'click', exportConfig);
  on('#unsyncedExport', 'click', exportConfig);

  on('#exportJsonBtn', 'click', function () {
    download('apps.json', JSON.stringify(cleanApps(), null, 2), 'application/json');
    toast('apps.json diunduh');
  });

  on('#importBtn', 'click', function () { $('#importFile').click(); });
  on('#importFile', 'change', function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var list = Array.isArray(data) ? data : data.apps;
        if (!Array.isArray(list)) throw new Error('format');
        var valid = list.map(normalize).filter(function (a) { return a.name && safeUrl(a.url); });
        if (!confirm('Ganti daftar saat ini dengan ' + valid.length + ' app dari file?')) return;
        apps = valid;
        persist();
        render();
        toast(valid.length + ' app diimpor');
      } catch (err) {
        alert('File tidak valid. Gunakan JSON berupa array app atau objek { "apps": [...] }.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  });

  on('#resetBtn', 'click', function () {
    if (!state.local) { toast('Sudah sama dengan config.js'); return; }
    if (!confirm('Kembali ke isi config.js?\n\nDaftar saat ini akan dicadangkan dan bisa dipulihkan lewat tombol "Pulihkan".')) return;
    var backup = { at: new Date().toISOString(), apps: cleanApps() };
    localStorage.setItem(LS_BACKUP, JSON.stringify(backup));
    download('apps-cadangan-' + backup.at.slice(0, 10) + '.json', JSON.stringify(backup.apps, null, 2), 'application/json');
    localStorage.removeItem(LS_APPS);
    apps = (cfg.apps || []).map(normalize);
    state.local = false;
    render();
    toast('Kembali ke config.js — cadangan disimpan');
  });

  on('#restoreBtn', 'click', function () {
    var b = readBackup();
    if (!b || !confirm('Pulihkan ' + b.apps.length + ' app dari cadangan? Daftar saat ini akan diganti.')) return;
    apps = b.apps.map(normalize);
    persist();
    localStorage.removeItem(LS_BACKUP);
    render();
    toast('Cadangan dipulihkan');
  });

  on('#dismissBackup', 'click', function () {
    if (!confirm('Hapus cadangan ini? Tindakan ini tidak bisa dibatalkan.')) return;
    localStorage.removeItem(LS_BACKUP);
    render();
  });

  /* ---------------- Search & keyboard ---------------- */
  var search = $('#search');
  search.addEventListener('input', function () { state.query = search.value.trim(); render(); });
  search.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var first = $('#content .card[href]');
      if (first) first.click();
    } else if (e.key === 'Escape') {
      search.value = '';
      state.query = '';
      render();
      search.blur();
    }
  });

  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && !(dlg && dlg.open)) {
      e.preventDefault();
      search.focus();
    }
  });

  on('#editBtn', 'click', function () {
    state.editing = !state.editing;
    render();
  });

  /* ---------------- Init ---------------- */
  renderHeader();
  if (cfg.showClock && $('#clock')) {
    $('#clock').hidden = false;
    tickClock();
    setInterval(tickClock, 15000);
  }
  render();
})();
