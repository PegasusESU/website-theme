// Light, dark or auto (follow the device). Loaded in <head> before the page
// paints, so a dark page never flashes white. The choice is kept in this
// browser only. Shared by every Pegasus ESU tool (website-theme).
(function () {
  var KEY = 'pegasus-theme';
  var BAR = { light: '#7413dc', dark: '#3d1278' };
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function choice() {
    var c = null;
    try { c = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
    return c === 'light' || c === 'dark' ? c : 'auto';
  }

  function apply() {
    var c = choice();
    var theme = c === 'auto' ? (media && media.matches ? 'dark' : 'light') : c;
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', BAR[theme]);
    var inputs = document.querySelectorAll('input[name="theme"]');
    for (var i = 0; i < inputs.length; i++) inputs[i].checked = inputs[i].value === c;
  }

  function set(c) {
    try {
      if (c === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, c);
    } catch (e) { /* private mode: still switches for this visit */ }
    apply();
  }

  apply();
  if (media) {
    if (media.addEventListener) media.addEventListener('change', apply);
    else if (media.addListener) media.addListener(apply);
  }
  document.addEventListener('DOMContentLoaded', apply);
  document.addEventListener('change', function (e) {
    if (e.target && e.target.name === 'theme') set(e.target.value);
  });
  // Groups of links in the app bar (.appnav-group): a button opens a list of links.
  function closeGroups(except) {
    var open = document.querySelectorAll('.appnav-trigger[aria-expanded="true"]');
    for (var i = 0; i < open.length; i++) {
      if (open[i].parentNode === except) continue;
      open[i].setAttribute('aria-expanded', 'false');
      open[i].nextElementSibling.hidden = true;
    }
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('.appnav-trigger') : null;
    if (t) {
      var menu = t.nextElementSibling;
      var show = menu.hidden;
      closeGroups(t.parentNode);
      menu.hidden = !show;
      t.setAttribute('aria-expanded', String(show));
    } else {
      closeGroups(null);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = document.querySelector('.appnav-trigger[aria-expanded="true"]');
    if (open) { closeGroups(null); open.focus(); }
  });
  // Another tab changed it.
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(); });
})();
