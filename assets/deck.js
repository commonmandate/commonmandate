// Common Mandate presentation: keyboard/tap navigation, scaling, URL hash, fullscreen.
(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var bar = document.querySelector('.deck-progress span');
  var count = document.querySelector('.deck-count');
  var hint = document.querySelector('.deck-hint');
  var i = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));

  slides.forEach(function (s, n) {
    var num = document.createElement('span');
    num.className = 'num';
    num.textContent = (n + 1) + ' / ' + slides.length;
    s.appendChild(num);
  });

  function fit() {
    var k = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    slides.forEach(function (s) { s.style.transform = 'scale(' + k + ')'; });
  }

  function show(n) {
    i = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach(function (s, k) { s.classList.toggle('current', k === i); });
    bar.style.width = ((i + 1) / slides.length * 100) + '%';
    count.textContent = (i + 1) + ' / ' + slides.length;
    if (history.replaceState) history.replaceState(null, '', '#' + (i + 1));
  }

  function full() {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); }
    else { document.exitFullscreen && document.exitFullscreen(); }
  }

  document.addEventListener('keydown', function (e) {
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].indexOf(e.key) > -1) { e.preventDefault(); show(i + 1); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].indexOf(e.key) > -1) { e.preventDefault(); show(i - 1); }
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(slides.length - 1);
    else if (e.key === 'f' || e.key === 'F') full();
    else if (e.key === 'Escape' && !document.fullscreenElement) {
      var exit = document.querySelector('.deck-exit');
      if (exit) location.href = exit.getAttribute('href');
    }
  });

  document.querySelector('.deck').addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    show(e.clientX < window.innerWidth / 3 ? i - 1 : i + 1);
  });

  var x0 = null;
  document.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) show(dx < 0 ? i + 1 : i - 1);
    x0 = null;
  });

  document.querySelectorAll('.deck-controls button').forEach(function (b) {
    b.addEventListener('click', function () {
      var a = b.getAttribute('data-act');
      if (a === 'prev') show(i - 1); else if (a === 'next') show(i + 1); else full();
    });
  });

  window.addEventListener('resize', fit);
  window.addEventListener('hashchange', function () { show((parseInt(location.hash.slice(1), 10) || 1) - 1); });
  setTimeout(function () { hint && hint.classList.add('hide'); }, 4000);
  fit();
  show(i);
})();
