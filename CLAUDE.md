# MOZLYT: notes for anyone (human or AI) working in this repository

- **UI standard (owner requirement):** no browser pop-ups (`alert`, `confirm`, `prompt`) and no phone or browser dropdown lists. Use `LZ.ui` from `js/mz-ui.js`. Every page with a dropdown or dialog loads `<script src="/js/mz-ui.js"></script>` before `mz-api.js`. Read `docs/ui-standard.md` before touching any page.
- **Design standard:** colours, layout and wording are in `docs/design-standard.md`. Green is the only action colour; never use the Lytmoz browns.
- **Guards:** run `node --test tests/*.test.mjs` before every pull request. They run automatically on GitHub too.
- **Releases:** this is a live customer site. Work on a branch, test, open a pull request, and merge only with the owner's go-ahead.
- **Service worker:** bump `CACHE` in `sw.js` when shared scripts or pages change, so phones pick up the new version.
- **Hosting:** mozlyt.com is served by Cloudflare (Worker `mozlyt-site`, set up in `wrangler.jsonc`), which publishes `main` on every push. `cloudflare/site.js` makes addresses behave as they did on GitHub Pages. Files that must not be published go in `.assetsignore`.
