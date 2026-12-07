// Common Mandate site behaviour: menu toggle, theme toggle, table-of-contents highlight.
(function () {
  var root = document.documentElement;

  var menu = document.querySelector('.menu-btn');
  var nav = document.getElementById('site-nav');
  if (menu && nav) {
    menu.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var themeBtn = document.querySelector('.theme-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var current = root.dataset.theme ||
        (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      var next = current === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // Rebuild the contact email link (kept out of the HTML source to avoid spam harvesters).
  document.querySelectorAll('.eml').forEach(function (el) {
    var r = function (x) { return x.split('').reverse().join(''); };
    var addr = r(el.getAttribute('data-u')) + '@' + r(el.getAttribute('data-d'));
    var a = document.createElement('a');
    a.href = 'mailto:' + addr;
    a.textContent = addr;
    el.replaceWith(a);
  });

  // Close the language menu when clicking elsewhere.
  document.addEventListener('click', function (e) {
    document.querySelectorAll('details.lang[open]').forEach(function (d) {
      if (!d.contains(e.target)) d.removeAttribute('open');
    });
  });

  // On small screens, start with the white paper's contents collapsed.
  var tocDetails = document.querySelector('.toc details');
  if (tocDetails && window.matchMedia('(max-width: 979px)').matches) tocDetails.removeAttribute('open');

  // Highlight the current section in the white paper's contents.
  var links = document.querySelectorAll('.toc a');
  if (links.length && 'IntersectionObserver' in window) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (a) { a.classList.remove('active'); });
          map[en.target.id].classList.add('active');
        }
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    document.querySelectorAll('.prose h2[id], .prose h3[id]').forEach(function (h) { obs.observe(h); });
  }
})();
