// Shows which release is running at the foot of the page. Each deploy gets a new
// Cloudflare id, so this is how to tell that a deploy has gone live. If the
// version can't be fetched the line stays empty (and hidden).
(function () {
  function show() {
    var el = document.getElementById('sitefoot-version');
    if (!el || !window.fetch) return;
    fetch('/api/version', { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (v) {
        if (!v || !v.version) return;
        var parts = ['Version ' + v.version];
        var d = v.deployment;
        if (d && d.id) parts.push('deployment ' + String(d.id).slice(0, 8));
        var when = d && d.deployedAt ? new Date(d.deployedAt) : null;
        if (when && !isNaN(when)) parts.push(when.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }));
        el.textContent = parts.join(' · ');
      })
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
})();
