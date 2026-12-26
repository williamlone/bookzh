(function () {
  'use strict';
  var COOKIE_DAYS = 365;
  var DEFAULT_SIZE = 19;
  var DEFAULT_THEME = 'day';
  var DEFAULT_LINE = '2.05';
  var DEFAULT_PAGE = 'chapter';
  var DEFAULT_COVER = 'show';
  var MIN_SIZE = 15;
  var MAX_SIZE = 26;
  var THEMES = ['day', 'cream', 'green', 'night'];
  var PAGES = ['chapter', 'scroll'];
  var COVERS = ['show', 'hide'];

  function getCookie(name) {
    var parts = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (p.indexOf(name + '=') === 0) {
        try { return decodeURIComponent(p.slice(name.length + 1)); }
        catch (e) { return null; }
      }
    }
    return null;
  }
  function setCookie(name, value) {
    document.cookie = name + '=' + encodeURIComponent(value) +
      ';path=/;max-age=' + (COOKIE_DAYS * 86400) + ';SameSite=Lax';
  }

  var size = parseInt(getCookie('jd_font'), 10);
  if (isNaN(size) || size < MIN_SIZE || size > MAX_SIZE) size = DEFAULT_SIZE;
  var theme = getCookie('jd_theme');
  if (THEMES.indexOf(theme) === -1) theme = DEFAULT_THEME;
  var line = getCookie('jd_line');
  if (['1.7', '2.05', '2.4'].indexOf(line) === -1) line = DEFAULT_LINE;
  var page = getCookie('jd_page');
  if (PAGES.indexOf(page) === -1) page = DEFAULT_PAGE;
  var cover = getCookie('jd_cover');
  if (COVERS.indexOf(cover) === -1) cover = DEFAULT_COVER;

  function apply() {
    document.documentElement.style.setProperty('--reader-size', size + 'px');
    document.documentElement.style.setProperty('--reader-line-height', line);
    document.body.classList.remove('theme-day', 'theme-cream', 'theme-green', 'theme-night');
    document.body.classList.add('theme-' + theme);
    document.body.classList.toggle('page-scroll', page === 'scroll');
    document.body.classList.toggle('no-cover', cover === 'hide');
    document.querySelectorAll('[data-set-cover]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.setCover === cover);
    });
    var val = document.getElementById('font-size-value');
    if (val) val.textContent = size + 'px';
    document.querySelectorAll('[data-set-theme]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.setTheme === theme);
    });
    document.querySelectorAll('[data-set-line]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.setLine === line);
    });
    document.querySelectorAll('[data-set-page]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.setPage === page);
    });
  }
  apply();

  var panel = document.getElementById('settings-panel');
  var mask = document.querySelector('.settings-mask');
  function togglePanel(open) {
    if (!panel) return;
    var show = open === undefined ? !panel.classList.contains('open') : open;
    panel.classList.toggle('open', show);
    if (mask) mask.hidden = !show;
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-open-settings]')) { togglePanel(true); return; }
    if (e.target.closest('[data-close-settings]')) { togglePanel(false); return; }
    var step = e.target.closest('[data-font-step]');
    if (step) {
      size = Math.max(MIN_SIZE, Math.min(MAX_SIZE, size + parseInt(step.dataset.fontStep, 10)));
      setCookie('jd_font', size);
      apply();
      return;
    }
    var themeBtn = e.target.closest('[data-set-theme]');
    if (themeBtn) {
      theme = themeBtn.dataset.setTheme;
      setCookie('jd_theme', theme);
      apply();
      return;
    }
    var lineBtn = e.target.closest('[data-set-line]');
    if (lineBtn) {
      line = lineBtn.dataset.setLine;
      setCookie('jd_line', line);
      apply();
      return;
    }
    var pageBtn = e.target.closest('[data-set-page]');
    if (pageBtn) {
      page = pageBtn.dataset.setPage;
      setCookie('jd_page', page);
      apply();
      return;
    }
    var coverBtn = e.target.closest('[data-set-cover]');
    if (coverBtn) {
      cover = coverBtn.dataset.setCover;
      setCookie('jd_cover', cover);
      apply();
      return;
    }
    if (e.target.closest('#settings-reset')) {
      size = DEFAULT_SIZE; theme = DEFAULT_THEME; line = DEFAULT_LINE; page = DEFAULT_PAGE; cover = DEFAULT_COVER;
      setCookie('jd_font', size); setCookie('jd_theme', theme);
      setCookie('jd_line', line); setCookie('jd_page', page); setCookie('jd_cover', cover);
      apply();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') togglePanel(false);
  });

  /* 滚动翻页：滚动到底部自动进入下一章 */
  var goingNext = false;
  var nextLink = document.querySelector('.chapter-nav .nav-next[href]');
  var hint = document.getElementById('scroll-next-hint');
  function showHint(text) {
    if (!hint) return;
    hint.textContent = text;
    hint.hidden = false;
  }
  window.addEventListener('scroll', function () {
    if (page !== 'scroll' || goingNext || !nextLink || !document.getElementById('reader')) return;
    var doc = document.documentElement;
    var distanceToBottom = doc.scrollHeight - (window.innerHeight + window.scrollY);
    if (distanceToBottom <= 24 && window.scrollY > 120) {
      goingNext = true;
      showHint('正在进入下一章…');
      setTimeout(function () { window.location.href = nextLink.href; }, 600);
    }
  }, { passive: true });
})();
