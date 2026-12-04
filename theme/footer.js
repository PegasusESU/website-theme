// Shows which release is running at the foot of the page. Each deploy gets a new
// Cloudflare id, so this is how to tell that a deploy has gone live. With nothing to show the
// line stays hidden. A tool that works offline can keep the last answer in the browser, so the
// line still shows with no signal: <span class="sitefoot-version" id="sitefoot-version" data-keep>.
// Say so in the privacy policy if you do.
(function () {
  var KEY = 'pegasus-version';
  function show() {
    var el = document.getElementById('sitefoot-version');
    if (!el || !window.fetch) return;
    function part(text, title) {
      var s = document.createElement('span');
      s.textContent = text;
      if (title) s.title = title;
      return s;
    }
    function render(v) {
      var parts = [part('Version ' + v.version)];
      var d = v.deployment;
      var when = d && d.deployedAt ? new Date(d.deployedAt) : null;
      if (when && !isNaN(when)) parts.push(part('Deployed ' + when.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })));
      if (d && d.id) parts.push(part('Deployment ' + String(d.id).slice(0, 8), d.id));
      el.replaceChildren.apply(el, parts);
    }
    var keep = el.hasAttribute('data-keep');
    if (keep) {
      try { var kept = JSON.parse(localStorage.getItem(KEY) || 'null'); if (kept && kept.version) render(kept); } catch (e) { /* nothing kept */ }
    }
    fetch('/api/version', { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (v) {
        if (!v || !v.version) return;
        render(v);
        if (keep) {
          try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode */ }
        }
      })
      .catch(function () { /* offline: keep what was shown */ });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
})();
