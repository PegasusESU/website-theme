// Light, dark or auto (follow the device). Loaded in <head> before the page
// paints, so a dark page never flashes white. The choice is kept in a cookie that
// every tool on pegasusesu.org.uk shares. Shared by every Pegasus ESU tool (website-theme).
(function () {
  var KEY = 'pegasus-theme';
  var SITE = 'pegasusesu.org.uk';
  var BAR = { light: '#7413dc', dark: '#3d1278' };
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var picked = null; // this visit's choice, in case cookies are blocked

  function saved() {
    var m = document.cookie.match(/(?:^|;\s*)pegasus-theme=(light|dark|auto)(?=;|$)/);
    return m ? m[1] : null;
  }

  // Auto is saved too: no cookie means nothing has been chosen yet.
  function save(c) {
    var host = location.hostname;
    var shared = host === SITE || host.slice(-SITE.length - 1) === '.' + SITE;
    document.cookie = KEY + '=' + c + '; Path=/; Max-Age=31536000; SameSite=Lax' +
      (shared ? '; Domain=' + SITE : '') + (location.protocol === 'https:' ? '; Secure' : '');
  }

  // Up to 1.6 each tool kept its own choice in localStorage. It becomes the shared one if
  // there isn't one yet, and is then removed so it can't come back later.
  function moveOld() {
    try {
      var old = localStorage.getItem(KEY);
      if (!old) return;
      if (!saved() && (old === 'light' || old === 'dark')) save(old);
      if (saved()) localStorage.removeItem(KEY);
    } catch (e) { /* storage blocked */ }
  }

  function choice() {
    return saved() || picked || 'auto';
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
    picked = c;
    save(c);
    apply();
  }

  moveOld();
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
  // Another tab or tool may have changed it while this page was out of sight.
  document.addEventListener('visibilitychange', function () { if (!document.hidden) apply(); });
  window.addEventListener('focus', apply);
  window.addEventListener('pageshow', apply);
})();

// The name in the title and on the page, and the footer's logo, follow the address: "1st Stratton" on 1ststratton.org.uk,
// "Pegasus ESU" (as the pages are written) everywhere else. Legal text (.legal-page) and anything
// marked data-brand-keep stay as written on both.
(function () {
  var BRANDS = { '1ststratton.org.uk': '1st Stratton' };
  var host = location.hostname;
  var domain = Object.keys(BRANDS).filter(function (d) { return host === d || host.slice(-d.length - 1) === '.' + d; })[0];
  if (!domain) return;
  var NAME = BRANDS[domain];
  var LOGO = /(\/assets\/theme\/img\/)pegasus-esu-(purple|white)\.png/;
  var ATTRIBUTES = ['title', 'aria-label', 'alt', 'placeholder', 'content'];
  // Left alone: code, what people type, and options whose text is the value the form sends.
  var KEEP = 'script, style, textarea, [contenteditable]:not([contenteditable="false"]), option:not([value]), .legal-page, [data-brand-keep]';

  // The "More tools" link goes to the tools page on the same domain.
  var TOOLS = 'https://tools.pegasusesu.org.uk';

  function rename(text) { return text.replace(/Scouts\s+Pegasus\s+ESU/g, NAME + ' Scouts').replace(/Pegasus\s+ESU/g, NAME); }

  function swap(node) {
    if (node.nodeType === 3) {
      if (node.parentElement && node.parentElement.closest(KEEP)) return;
      var text = rename(node.data);
      if (text !== node.data) node.data = text;
      return;
    }
    if (node.nodeType !== 1 || node.closest(KEEP)) return;
    ATTRIBUTES.forEach(function (name) {
      var value = node.getAttribute(name);
      if (value !== null && rename(value) !== value) node.setAttribute(name, rename(value));
    });
    var src = node.getAttribute('src');
    if (node.tagName === 'IMG' && LOGO.test(src)) {
      node.setAttribute('src', src.replace(LOGO, '$11st-stratton-$2.png'));
      // Its own shape. The file has clear space round the lock-up, so 44px shows it at the Pegasus logo's 28px.
      node.setAttribute('width', '97');
      node.setAttribute('height', '44');
    }
    var href = node.getAttribute('href');
    if (href === TOOLS || href === TOOLS + '/') node.setAttribute('href', 'https://tools.' + domain);
    for (var child = node.firstChild; child; child = child.nextSibling) swap(child);
  }

  swap(document.documentElement);
  // The rest of the page as it is read in, and whatever scripts add or change later.
  new MutationObserver(function (changes) {
    changes.forEach(function (change) {
      if (change.type === 'childList') Array.prototype.forEach.call(change.addedNodes, swap);
      else swap(change.target);
    });
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES });
})();
