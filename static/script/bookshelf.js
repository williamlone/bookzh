(function () {
  'use strict';
  var SHELF_KEY = 'jd_shelf';
  var HISTORY_KEY = 'jd_history';

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; }
    catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function getShelf() { return readJSON(SHELF_KEY, []); }
  function getHistory() { return readJSON(HISTORY_KEY, []); }

  function parseData(el) {
    var v = JSON.parse(el.textContent);
    return typeof v === 'string' ? JSON.parse(v) : v;
  }

  var dataEl = document.getElementById('books-data');
  var siteBooks = {};
  if (dataEl) {
    parseData(dataEl).forEach(function (b) { siteBooks[b.slug] = b; });
  }

  function syncShelfButtons() {
    var shelf = getShelf();
    document.querySelectorAll('.shelf-btn').forEach(function (btn) {
      var inShelf = shelf.indexOf(btn.dataset.slug) !== -1;
      btn.classList.toggle('in-shelf', inShelf);
      if (btn.dataset.origLabel === undefined) btn.dataset.origLabel = btn.textContent.trim();
      btn.textContent = inShelf ? '✓ 已在书架' : btn.dataset.origLabel;
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.shelf-btn');
    if (!btn) return;
    var slug = btn.dataset.slug;
    var shelf = getShelf();
    var i = shelf.indexOf(slug);
    if (i === -1) shelf.push(slug); else shelf.splice(i, 1);
    writeJSON(SHELF_KEY, shelf);
    syncShelfButtons();
    if (document.getElementById('shelf-books')) renderBookshelf();
  });

  var reader = document.getElementById('reader');
  if (reader) {
    var slug = reader.dataset.bookSlug;
    var url = reader.dataset.chapterUrl;
    var title = reader.dataset.chapterTitle;
    var name = reader.dataset.bookName;
    var hist = getHistory().filter(function (h) { return h.url !== url; });
    hist.unshift({ slug: slug, name: name, url: url, chapter: title });
    writeJSON(HISTORY_KEY, hist.slice(0, 40));
  }

  if (document.getElementById('shelf-books')) renderBookshelf();

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderBookshelf() {
    var shelf = getShelf();
    var box = document.getElementById('shelf-books');
    var empty = document.getElementById('shelf-empty');
    var hist = getHistory();
    box.innerHTML = shelf.map(function (slug) {
      var b = siteBooks[slug];
      if (!b) return '';
      var last = hist.find(function (h) { return h.slug === slug; });
      var link = last ? last.url : b.first_chapter;
      return '<article class="book-card">' +
        '<div class="book-card-top">' +
        '<a class="book-cover cover-sm" href="/' + b.slug + '/" style="--c1:' + b.cover_from + ';--c2:' + b.cover_to + '">' +
        '<span class="cover-title">' + escapeHTML(b.name) + '</span><span class="cover-author">' + escapeHTML(b.author) + '</span></a>' +
        '<div class="book-card-info">' +
        '<div class="book-card-badges"><a class="badge badge-cat" href="/category/' + b.category_en + '/">' + escapeHTML(b.category) + '</a></div>' +
        '<h3 class="book-card-title"><a href="/' + b.slug + '/">' + escapeHTML(b.name) + '</a></h3>' +
        '<p class="book-card-author">作者：' + escapeHTML(b.author) + '</p>' +
        '<p class="book-card-intro">' + (last ? ('上次读到：' + escapeHTML(last.chapter)) : escapeHTML((b.intro || '').slice(0, 70))) + '</p>' +
        '</div></div><div class="book-card-actions">' +
        '<a class="btn btn-primary" href="' + link + '">' + (last ? '继续阅读' : '开始阅读') + '</a>' +
        '<a class="btn btn-outline" href="/' + b.slug + '/">目录</a>' +
        '<button class="btn btn-ghost shelf-btn in-shelf" type="button" data-slug="' + b.slug + '" data-name="' + escapeHTML(b.name) + '">✓ 已在书架</button>' +
        '</div></article>';
    }).join('');
    empty.hidden = shelf.length > 0;

    var histBox = document.getElementById('read-history');
    var histEmpty = document.getElementById('history-empty');
    histBox.innerHTML = hist.slice(0, 20).map(function (h) {
      return '<div class="history-item"><a class="h-book" href="/' + h.slug + '/">' + escapeHTML(h.name) + '</a>' +
        '<a class="h-chapter" href="' + h.url + '">' + escapeHTML(h.chapter) + '</a></div>';
    }).join('');
    histEmpty.hidden = hist.length > 0;
  }

  var clearBtn = document.getElementById('clear-history');
  if (clearBtn) clearBtn.addEventListener('click', function () {
    writeJSON(HISTORY_KEY, []);
    renderBookshelf();
  });

  window.syncShelfButtons = syncShelfButtons;
  syncShelfButtons();
})();
