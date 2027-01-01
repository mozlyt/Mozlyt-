// MOZLYT website on Cloudflare: fills the gaps GitHub Pages used to fill.
// Cloudflare first serves any file whose address matches exactly (about.html, img/logo.png ...),
// and only calls this code when nothing matches, so it runs for few visits.
//   /          -> index.html          /gh/      -> gh/index.html
//   /about     -> about.html          /gh       -> redirect to /gh/
//   /learn.html -> the seller page in learner mode, dressed as the MOZLYT Training app
//                  (its own install file, icon and title, so it installs as a separate app)
//   anything else -> 404.html with a "not found" status
const HAS_EXT = /\.[a-z0-9]+$/i;

async function asset(env, request, url, path) {
  const res = await env.ASSETS.fetch(new Request(new URL(path + url.search, url), request));
  return res.status === 200 ? res : null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = decodeURIComponent(url.pathname);
    const last = path.slice(path.lastIndexOf('/') + 1);

    if (path === '/learn.html' || path === '/learn') {
      const r = await asset(env, request, url, '/seller.html');
      if (r) {
        const headers = new Headers(r.headers);
        headers.delete('etag'); headers.set('cache-control', 'no-cache');
        return new HTMLRewriter()
          .on('link[rel="manifest"]', { element(e) { e.setAttribute('href', '/learn.webmanifest'); } })
          .on('link[rel="apple-touch-icon"]', { element(e) { e.setAttribute('href', '/img/app-learn-180.png'); } })
          .on('title', { element(e) { e.setInnerContent('Learn with MOZLYT'); } })
          .transform(new Response(r.body, { status: 200, headers }));
      }
    }

    if (path.endsWith('/')) {
      const r = await asset(env, request, url, path + 'index.html');
      if (r) return r;
    } else if (!HAS_EXT.test(last)) {
      const r = await asset(env, request, url, path + '.html');
      if (r) return r;
      if (await asset(env, request, url, path + '/index.html')) {
        return Response.redirect(url.origin + url.pathname + '/' + url.search, 301);
      }
    }

    const nf = await env.ASSETS.fetch(new Request(new URL('/404.html', url), request));
    return new Response(nf.body, { status: 404, headers: nf.headers });
  },
};
