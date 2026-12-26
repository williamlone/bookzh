(function () {
  'use strict';

  var hero = document.querySelector('.hero-featured');
  var dataEl = document.getElementById('books-data');
  if (!hero || !dataEl) return;

  var books = JSON.parse(dataEl.textContent);
  if (typeof books === 'string') books = JSON.parse(books);
  if (!Array.isArray(books) || !books.length) return;

  var dayIndex = Math.floor(Date.now() / 86400000);
  var book = books[dayIndex % books.length];

  var cover = hero.querySelector('.book-cover');
  if (cover) {
    cover.setAttribute('href', '/' + book.slug + '/');
    cover.setAttribute('aria-label', book.name);
    cover.style.setProperty('--c1', book.cover_from);
    cover.style.setProperty('--c2', book.cover_to);
    var coverTitle = cover.querySelector('.cover-title');
    var coverAuthor = cover.querySelector('.cover-author');
    if (coverTitle) coverTitle.textContent = book.name;
    if (coverAuthor) coverAuthor.textContent = book.author;
  }

  var info = hero.querySelector('.hero-book-info');
  if (!info) return;

  var title = info.querySelector('h1');
  var author = info.querySelector('.hero-author');
  var intro = info.querySelector('.hero-intro');
  var meta = info.querySelector('.hero-meta');
  var actions = info.querySelector('.hero-actions');
  if (title) title.textContent = book.name;
  if (author) author.textContent = book.author;
  if (intro) {
    var chars = Array.from(book.intro || '');
    intro.textContent = chars.length > 160 ? chars.slice(0, 160).join('') + '…' : chars.join('');
  }
  if (meta) {
    var cat = meta.querySelector('a');
    var spans = meta.querySelectorAll('span');
    if (cat) {
      cat.setAttribute('href', '/category/' + book.category_en + '/');
      cat.textContent = book.category;
    }
    if (spans[0]) spans[0].textContent = Number(book.words).toLocaleString('en-US') + ' 字';
    if (spans[1]) spans[1].textContent = book.chapters + ' 章';
  }
  if (actions) {
    var links = actions.querySelectorAll('a');
    var shelfBtn = actions.querySelector('.shelf-btn');
    if (links[0]) links[0].setAttribute('href', book.first_chapter);
    if (links[1]) links[1].setAttribute('href', '/' + book.slug + '/');
    if (shelfBtn) {
      shelfBtn.dataset.slug = book.slug;
      shelfBtn.dataset.name = book.name;
    }
  }

  if (typeof window.syncShelfButtons === 'function') window.syncShelfButtons();
})();
