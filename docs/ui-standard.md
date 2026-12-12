# MOZLYT UI standard: pop-ups, notifications and dropdowns

This is the same standard as Lytmoz Admin HQ, agreed with the owner, Mensah Augustus, on 10 and 12 Dec 2026. It applies to every MOZLYT page and app (admin, franchise, seller, rider, provider, store, and the public and country pages) and to anything added later.

## The rule
1. **No browser pop-ups.** Never use `alert()`, `confirm()` or `prompt()`. Use the shared system in `js/mz-ui.js` (`LZ.ui`).
2. **No phone or browser dropdown lists.** Every `<select>` opens the MOZLYT list automatically. Never add `data-native`.
3. **Specific questions, clear confirmations.** Ask "Cancel order #1042 for Ama?", never a generic "Are you sure?". Action buttons name the action ("Cancel order", not "OK"). Anything that can't be undone says so.
4. **MOZLYT colours.** Pop-ups use each page's own colours, light on public pages and dark on app pages. Nothing should look like the browser or the phone.
5. **Phone first.** Pop-ups are bottom sheets on phones and centred panels on wider screens. Focus stays inside, and Escape cancels.

## How to use it
Add one tag before `mz-api.js` on any page with a dropdown or a dialog. The styles are built in.
```html
<script src="/js/mz-ui.js"></script><script src="/js/mz-api.js" defer></script>
```
```js
var UI = LZ.ui.for('Seller dashboard');
UI.confirm({ title: 'Remove "Shea butter 250 g" from your shop?', points: ['Buyers stop seeing it today.'], action: 'Remove product',
  danger: true, run: function () { return api.remove(id); }, done: 'Product removed.' });
UI.ask({ title: 'Why are you rejecting this order?', fields: [{ name: 'why', label: 'Reason the buyer will see', type: 'textarea', required: true, min: 3 }],
  action: 'Reject order', run: function (v) { return api.reject(id, v.why); } });
UI.ok('Saved.'); UI.warn('…'); UI.fail(err, { title: 'The order could not be saved' });
```
- `danger: true` makes the action red and puts focus on Cancel.
- `irreversible: true` adds "This cannot be undone."
- `typeToConfirm: 'Name'` makes the person type the name first.
- `run` does the action inside the dialog. It shows "Working…", closes on success, and on failure keeps the dialog open with the reason in plain words.
- Dropdowns need no code: put the `<select>` inside a `<label>`, or give it `aria-label`, so the list has a title.

## Quick form for existing code
Inside an `async` function you can swap a browser pop-up one for one: `if (!(await mzConfirm('Delete this lesson?'))) return;`, `var n = await mzPrompt('Reason (optional)');`, `await mzAlert('Saved.')`. The title is the first line, the action button is named from the first word (Delete, Remove, Reset and similar are red). Use `LZ.ui.for('App').confirm / ask` when you need a specific action name, points or fields.

## Guard
`tests/mz-ui.test.mjs` runs on every pull request (`.github/workflows/quality.yml`). It fails in any of these cases:
- a page with a dropdown or dialog doesn't load `js/mz-ui.js`;
- a dropdown opts out;
- the number of browser pop-ups goes up.

No browser pop-ups are left, and the test keeps it that way (`LEFT` is empty).

## Source
`js/mz-ui.js` is the same code as Lytmoz HQ's `assets/lz-ui.js` (repo `mozlyt/Lytmoz-`), with MOZLYT colours. If one changes, change the other the same way.
