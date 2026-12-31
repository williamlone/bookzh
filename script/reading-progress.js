(function () {
  'use strict';

  var bar = document.getElementById('reading-progress');
  var ticking = false;
  function updateProgress() {
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.max(0, Math.min(100, window.scrollY / max * 100)) : 0;
      bar.style.width = pct.toFixed(2) + '%';
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(updateProgress);
      ticking = true;
    }
  }, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  window.addEventListener('load', updateProgress);
  updateProgress();

  var toc = document.querySelector('.reader-sidebar .toc');
  if (!toc) return;
  var list = toc.querySelector('.toc-list');
  var current = toc.querySelector('.toc-list li.current');
  function revealCurrent() {
    if (!list || !current) return;
    var offset = current.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    list.scrollTop = Math.max(0, offset - list.clientHeight / 2 + current.clientHeight / 2);
  }
  toc.addEventListener('toggle', revealCurrent);
  revealCurrent();

  toc.addEventListener('click', function (e) {
    if (e.target.closest('.toc a') && window.matchMedia('(max-width:900px)').matches) {
      toc.removeAttribute('open');
    }
  });
})();
