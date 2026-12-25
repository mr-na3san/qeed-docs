/* Qeed docs: navigation, search, copy buttons, theme. No dependencies. */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- theme ---------- */
  var THEME_KEY = 'qeed-docs-theme';
  function applyTheme(name) {
    root.setAttribute('data-theme', name);
    var btn = $('themeBtn');
    if (btn) btn.setAttribute('aria-label', name === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  var stored = null;
  try { stored = localStorage.getItem(THEME_KEY); } catch (e) { stored = null; }
  if (stored === 'light' || stored === 'dark') applyTheme(stored);
  var themeBtn = $('themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.classList.add('theme-switching');
      applyTheme(next);
      setTimeout(function () { root.classList.remove('theme-switching'); }, 80);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage blocked */ }
    });
  }

  /* ---------- logo: drop assets/logo.png in and the monogram steps aside ---------- */
  var logoImgs = document.querySelectorAll('img.logo-img');
  for (var li = 0; li < logoImgs.length; li += 1) {
    (function (img) {
      var show = function () {
        var slot = img.closest('.brand, .sidebar-brand, .hero-logo') || img.parentNode;
        if (slot) slot.classList.add('has-logo');
      };
      if (img.complete) {
        if (img.naturalWidth > 0) show();
        return;
      }
      img.addEventListener('load', show);
      img.addEventListener('error', function () { img.removeAttribute('src'); });
    })(logoImgs[li]);
  }
  var iconLink = document.querySelector('link[rel="icon"]');
  if (iconLink) {
    var probe = new Image();
    probe.onerror = function () {
      iconLink.href = 'data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0e0c17"/><circle cx="15" cy="14.5" r="7" fill="none" stroke="#a78bfa" stroke-width="3"/><path d="M19.6 19.4 25 25" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/></svg>'
      );
    };
    probe.src = 'assets/logo.png';
  }

  /* ---------- copy buttons on every code block ---------- */
  function addCopyButtons() {
    var pres = document.querySelectorAll('pre.code');
    for (var i = 0; i < pres.length; i += 1) {
      (function (pre) {
        var host = pre.closest('.snippet') || pre.parentNode;
        var label = host.querySelector(':scope > .block-label');
        var btn = document.createElement('button');
        btn.className = 'copy-btn';
        btn.type = 'button';
        btn.textContent = 'Copy';
        btn.setAttribute('aria-label', 'Copy code to clipboard');
        btn.addEventListener('click', function () {
          var code = pre.querySelector('code');
          var text = code ? code.textContent : pre.textContent;
          var done = function () {
            btn.textContent = 'Copied';
            btn.classList.add('is-done');
            setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('is-done'); }, 1400);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
          } else {
            fallback(text, done);
          }
        });
        if (label) label.appendChild(btn); else host.appendChild(btn);
      })(pres[i]);
    }
  }
  function fallback(text, done) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* clipboard unavailable */ }
    document.body.removeChild(area);
  }

  /* ---------- reading progress ---------- */
  var bar = $('progressBar');
  function updateProgress() {
    if (!bar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var pct = max > 0 ? Math.min(100, Math.max(0, (doc.scrollTop || body.scrollTop) / max * 100)) : 0;
    bar.style.width = pct.toFixed(2) + '%';
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { updateProgress(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', updateProgress);

  /* ---------- mobile drawer ---------- */
  var menuBtn = $('menuBtn');
  var scrim = $('scrim');
  function setNav(open) {
    body.classList.toggle('nav-open', open);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setNav(!body.classList.contains('nav-open')); });
  if (scrim) scrim.addEventListener('click', function () { setNav(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && body.classList.contains('nav-open')) setNav(false);
  });

  /* ---------- anchor links on headings ---------- */
  var heads = document.querySelectorAll('.prose h2[id], .prose h3[id]');
  for (var h = 0; h < heads.length; h += 1) {
    var link = document.createElement('a');
    link.className = 'anchor-link';
    link.href = '#' + heads[h].id;
    link.textContent = '#';
    link.setAttribute('aria-label', 'Link to this section');
    heads[h].appendChild(link);
  }

  /* ---------- search ---------- */
  var DATA = window.QEED_SEARCH || [];
  var overlay = $('searchOverlay');
  var input = $('searchInput');
  var results = $('searchResults');
  var active = -1;
  var hits = [];

  function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function terms(q) {
    return q.toLowerCase().split(/\s+/).filter(function (t) { return t.length > 0; });
  }
  function snippet(text, ts) {
    var lower = text.toLowerCase();
    var at = -1;
    for (var i = 0; i < ts.length; i += 1) {
      var p = lower.indexOf(ts[i]);
      if (p !== -1 && (at === -1 || p < at)) at = p;
    }
    var start = at > 60 ? at - 60 : 0;
    if (start > 0) {
      var space = text.indexOf(' ', start);
      if (space !== -1 && space < at) start = space + 1;
    }
    var out = text.slice(start, start + 150);
    return (start > 0 ? '... ' : '') + out.trim() + (start + 150 < text.length ? ' ...' : '');
  }
  function mark(text, ts) {
    var out = escHtml(text);
    for (var i = 0; i < ts.length; i += 1) {
      var t = escHtml(ts[i]).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!t) continue;
      out = out.replace(new RegExp('(' + t + ')', 'ig'), '<mark>$1</mark>');
    }
    return out;
  }
  function search(q) {
    var ts = terms(q);
    if (ts.length === 0) return [];
    var scored = [];
    for (var i = 0; i < DATA.length; i += 1) {
      var row = DATA[i];
      var hay = (row.page + ' ' + row.title + ' ' + row.text).toLowerCase();
      var score = 0;
      var all = true;
      for (var t = 0; t < ts.length; t += 1) {
        var term = ts[t];
        var inTitle = row.title.toLowerCase().indexOf(term) !== -1;
        var inPage = row.page.toLowerCase().indexOf(term) !== -1;
        var count = hay.split(term).length - 1;
        if (count === 0) { all = false; break; }
        score += count + (inTitle ? 40 : 0) + (inPage ? 12 : 0);
      }
      if (all) scored.push({ row: row, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, 9).map(function (s) { return s.row; });
  }
  function render(ts) {
    results.innerHTML = '';
    active = -1;
    if (hits.length === 0) {
      results.innerHTML = '<li class="search-empty">No section matches that. Try a method name such as <code>merge</code>, an option such as <code>ttl</code>, or an error code.</li>';
      return;
    }
    for (var i = 0; i < hits.length; i += 1) {
      var row = hits[i];
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      var a = document.createElement('a');
      a.href = row.slug + '.html' + (row.anchor ? '#' + row.anchor : '');
      a.innerHTML = '<span class="sr-page">' + escHtml(row.page) + '</span>' +
        '<span class="sr-title">' + mark(row.title, ts) + '</span>' +
        '<span class="sr-text">' + mark(snippet(row.text, ts), ts) + '</span>';
      li.appendChild(a);
      results.appendChild(li);
    }
  }
  function move(delta) {
    var items = results.querySelectorAll('li');
    if (items.length === 0) return;
    active = (active + delta + items.length) % items.length;
    for (var i = 0; i < items.length; i += 1) items[i].classList.toggle('is-active', i === active);
    var el = items[active];
    el.scrollIntoView({ block: 'nearest' });
  }
  function openSearch() {
    if (!overlay) return;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    if (input) { input.value = ''; input.focus(); }
    hits = [];
    render([]);
  }
  function closeSearch() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.body.style.overflow = '';
    if (input) input.blur();
  }

  var searchBtn = $('searchBtn');
  var searchClose = $('searchClose');
  if (searchBtn) searchBtn.addEventListener('click', openSearch);
  if (searchClose) searchClose.addEventListener('click', closeSearch);
  if (overlay) {
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) closeSearch(); });
  }
  if (input) {
    input.addEventListener('input', function () {
      var ts = terms(input.value);
      hits = ts.length === 0 ? [] : search(input.value);
      render(ts);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var items = results.querySelectorAll('li a');
        var pick = active >= 0 ? items[active] : items[0];
        if (pick) window.location.href = pick.getAttribute('href');
      } else if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
    });
  }
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);
    if (!typing && (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) {
      e.preventDefault();
      openSearch();
    }
  });

  /* ---------- keep in-page anchors below the sticky topbar ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    var top = target.getBoundingClientRect().top + window.pageYOffset - 78;
    window.scrollTo({ top: top, behavior: 'smooth' });
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    setNav(false);
  });

  /* ---------- boot ---------- */
  if (window.QeedHighlight) window.QeedHighlight.run(document);
  addCopyButtons();
  updateProgress();

  /* Focus the section the URL points at, once layout settles. */
  if (window.location.hash.length > 1) {
    var initial = document.getElementById(window.location.hash.slice(1));
    if (initial) {
      setTimeout(function () {
        window.scrollTo({ top: initial.getBoundingClientRect().top + window.pageYOffset - 78, behavior: 'auto' });
      }, 30);
    }
  }
})();
