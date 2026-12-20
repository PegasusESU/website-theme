// Shows administrators which release is running, at the foot of the page. Each deploy gets a new
// Cloudflare id, so this is how to tell that a deploy has gone live. For everyone else, and in a tool
// without sign-in, the line stays hidden. A tool that works offline can keep the last answer in the
// browser, so an administrator still sees it with no signal:
// <span class="sitefoot-version" id="sitefoot-version" data-keep>. Say so in the privacy policy if you do.
(function () {
  var KEY = 'pegasus-version';
  // true or false, or null if it can't be found out just now.
  function isAdmin() {
    // A page that already knows says so on the account menu (account.js): data-admin only for those who may.
    var account = document.getElementById('appbar-account');
    if (account && account.hasAttribute('data-name')) {
      return Promise.resolve(Boolean(account.getAttribute('data-name') && account.getAttribute('data-admin')));
    }
    return fetch('/auth/me', { cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (res.status >= 500) return null;
        if (!res.ok || !/application\/json/.test(res.headers.get('Content-Type') || '')) return false;
        return res.json().then(function (body) {
          var user = body && body.user;
          return Boolean(user && (user.isLeader || user.isAdult) && user.roles && user.roles.indexOf('admin') > -1);
        });
      })
      .catch(function () { return null; });
  }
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
    isAdmin().then(function (admin) {
      if (admin === false) {
        try { localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
        return;
      }
      // Only an administrator's browser ever keeps it, so it is safe to show when nobody can be asked.
      if (keep) {
        try { var kept = JSON.parse(localStorage.getItem(KEY) || 'null'); if (kept && kept.version) render(kept); } catch (e) { /* nothing kept */ }
      }
      if (!admin) return;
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
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
})();
