// Light and dark mode, the parallax of the introduction, and the date of
// the last update. Every part does nothing where its element is absent.
(function () {
  'use strict';

  var root = document.documentElement;

  // ----- Light and dark -----
  // The choice is kept in local storage. Without one, the page follows the
  // system setting, in CSS alone.
  var button = document.querySelector('.toggle');
  var system = window.matchMedia('(prefers-color-scheme: dark)');

  function theme() {
    return root.dataset.theme || (system.matches ? 'dark' : 'light');
  }

  function show() {
    var dark = theme() === 'dark';
    if (button) button.setAttribute('aria-pressed', String(dark));
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#111111' : '#ffffff';
  }

  if (button) {
    button.hidden = false;
    button.addEventListener('click', function () {
      var next = theme() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
      show();
    });
  }
  if (system.addEventListener) system.addEventListener('change', show);
  show();

  // ----- Parallax -----
  // The styles move the dots and the portrait from --sy, the scroll position
  // in pixels. Nothing moves for a visitor who asked for reduced motion.
  var intro = document.querySelector('.intro');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var queued = false;

  function move() {
    queued = false;
    intro.style.setProperty('--sy', String(Math.min(window.scrollY, 1500)));
  }

  if (intro) {
    window.addEventListener('scroll', function () {
      if (queued || still.matches) return;
      queued = true;
      window.requestAnimationFrame(move);
    }, { passive: true });
    if (!still.matches) move();
  }

  // ----- Date of the last push to the repository of this site -----
  var line = document.getElementById('updated');
  if (!line) return;

  var key = 'lastPushDate';
  var maxAge = 1000 * 60 * 60;

  function write(iso) {
    var day = new Date(iso).toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
    line.textContent = 'Adam Bekkar, last updated ' + day;
  }

  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { cached = null; }
  if (cached && Date.now() - cached.fetchedAt < maxAge) { write(cached.date); return; }

  fetch('https://api.github.com/repos/Zeleph25/adam.bekkar.ch/commits/main')
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data) return;
      var date = data.commit.committer.date;
      write(date);
      try { localStorage.setItem(key, JSON.stringify({ date: date, fetchedAt: Date.now() })); } catch (e) { /* private mode */ }
    })
    .catch(function () { /* offline: the static line stays */ });
})();

// Click a picture that is not a link to see it larger. Arrows move within the
// same gallery; Escape, the close button or a click on the backdrop closes it.
(function () {
  var imgs = Array.prototype.filter.call(document.querySelectorAll('main img, article img, .intro img'), function (img) {
    return !img.closest('a') && !img.closest('.no-zoom');
  });
  if (!imgs.length || !window.HTMLDialogElement) return;

  function largest(img) {
    var best = img.currentSrc || img.src, bestW = 0;
    (img.getAttribute('srcset') || '').split(',').forEach(function (part) {
      var bits = part.trim().split(/\s+/), w = parseInt(bits[1], 10) || 0;
      if (bits[0] && w > bestW) { bestW = w; best = bits[0]; }
    });
    return best;
  }
  function caption(img) {
    var fig = img.closest('figure');
    var cap = fig && fig.querySelector('figcaption');
    if (!cap) { var outer = fig && fig.parentElement && fig.parentElement.closest('figure'); cap = outer && outer.querySelector(':scope > figcaption'); }
    return cap ? cap.textContent.trim() : '';
  }
  function group(img) {
    var g = img.closest('.gallery') ;
    return g ? imgs.filter(function (i) { return g.contains(i); }) : [img];
  }

  var dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.innerHTML = '<button class="lb-close" aria-label="Close">&times;</button>' +
    '<button class="lb-prev" aria-label="Previous picture">&lsaquo;</button>' +
    '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<button class="lb-next" aria-label="Next picture">&rsaquo;</button>';
  document.body.appendChild(dlg);
  var big = dlg.querySelector('img'), cap = dlg.querySelector('figcaption');
  var prev = dlg.querySelector('.lb-prev'), next = dlg.querySelector('.lb-next');
  var list = [], at = 0;

  function show(i) {
    at = (i + list.length) % list.length;
    var img = list[at];
    big.src = largest(img); big.alt = img.alt;
    var c = caption(img); cap.textContent = c; cap.hidden = !c;
    prev.hidden = next.hidden = list.length < 2;
  }
  imgs.forEach(function (img) {
    img.classList.add('zoomable');
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    function open() { list = group(img); show(list.indexOf(img)); dlg.showModal(); document.documentElement.classList.add('lb-open'); }
    img.addEventListener('click', open);
    img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
  dlg.addEventListener('close', function () { document.documentElement.classList.remove('lb-open'); big.removeAttribute('src'); });
  dlg.querySelector('.lb-close').addEventListener('click', function () { dlg.close(); });
  prev.addEventListener('click', function (e) { e.stopPropagation(); show(at - 1); });
  next.addEventListener('click', function (e) { e.stopPropagation(); show(at + 1); });
  dlg.addEventListener('click', function (e) { if (!e.target.closest('button')) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' && list.length > 1) show(at - 1);
    if (e.key === 'ArrowRight' && list.length > 1) show(at + 1);
  });
})();
