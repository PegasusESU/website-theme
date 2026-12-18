// Lets Cloudflare's bot detection (JavaScript Detections) run under a strict Content-Security-Policy.
//
// Cloudflare injects a small inline script into every HTML page. A policy with `script-src 'self'` blocks it ("Refused to
// execute a script because its hash, its nonce, or 'unsafe-inline' does not appear in the script-src directive"). Cloudflare's
// documented fix is a nonce in the policy's script-src, which it finds in the response header and adds to its own script.
// The nonce is random for each response. None of our own scripts use it (they are all files), so the policy stays as strict
// against injected scripts as before.
//
//   return withScriptNonce(await env.ASSETS.fetch(request));   // in the Worker, for pages served from public/
//
// That needs the Worker to see page requests: `assets.run_worker_first: true` in wrangler.jsonc.

const nonce = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};

/** The policy with 'nonce-…' added to script-src; unchanged if it has no script-src or already has a nonce. */
export function policyWithNonce(policy, value = nonce()) {
  if (typeof policy !== 'string') return policy;
  return policy.replace(/(^|;)(\s*script-src(?=[\s;]|$))([^;]*)/i, (whole, start, name, sources) => (/'nonce-/i.test(sources) ? whole : `${start}${name}${sources.trimEnd()} 'nonce-${value}'`));
}

/** A copy of an HTML response whose Content-Security-Policy carries a fresh nonce. Anything else is returned as it came. */
export function withScriptNonce(response) {
  const policy = response.headers.get('Content-Security-Policy');
  if (!policy || !/^text\/html/i.test(response.headers.get('Content-Type') || '')) return response;
  const next = policyWithNonce(policy);
  if (next === policy) return response;
  const headers = new Headers(response.headers);
  headers.set('Content-Security-Policy', next);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
