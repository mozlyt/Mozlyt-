# MOZLYT design standard

One look for every MOZLYT screen. Read this with `docs/ui-standard.md` before changing any page.

## Colours (one set for the whole site, from Dec 31, 2026)

Every MOZLYT screen uses one colour set: the public palette below. That covers the public pages, the 54 country sites, the shops (Ghana shop and seller shops), the logged-in apps (HQ, franchise, seller, rider, provider, which turn light through `css/mz-light.css`), the apps page, dialogs and emails.

| Job | Colour |
|---|---|
| Brand, button outlines, active tabs | Deep green `#0F4C3A` |
| Text, headings, footer, phone top bar | Charcoal `#1C2421` |
| Small text, notes, icons | Slate `#5C6864` |
| Page background | Alabaster `#F8F7F4` |
| Cards, inside of buttons | White `#FFFFFF` |
| Second buttons, selected tabs | Sage `#E8F1EE` (line `#CFE2DA`) |
| Thin lines and outlines | Mist `#E2E0DB` |
| Stars, badges, money totals (small only) | Gold `#C99A49` (the only gold) |
| Delete, errors, problems | Red `#B3261E` (the only red) |

Two screens stay dark on purpose: the front door (`index.html`) and the franchise sign-in card (`franchise.html`). Only there, on a near-black base, the bright green `#1F9D6B` is the action colour, because the deep green does not show on black.

- Phone top bar: every page and every app manifest sets `theme-color` / `theme_color` to charcoal `#1C2421`.
- The WhatsApp button keeps WhatsApp's own green `#25D366`.
- Never use the old navy (`#0E2A47`), its blue-greys and teal, the bright gold `#F2B134`, or other reds.
- Never use the Lytmoz browns or oranges (`#2a2118`, `#4a3a2b`, `#c98b66`, `#d99a73`, `#cfc8bd`, `#e6e1d8`) inside MOZLYT.
- Never use MOZLYT green as the main colour inside Lytmoz. Each brand keeps its own colour.
- Country sites are copies of one template (`_src/country-index.html` for the home page). Change colours in all of them together, and load `/css/mz-public.css` last in the head, like the Ghana pages.

## Public pages (palette from Dec 26, 2026)

The public customer pages (the Ghana site under `/gh/`, its locations and blog, the main about, blog, career and legal pages, and `pay.html`) use the owner's calm wellness palette, set in `css/mz-public.css`, which every one of those pages loads last in its head.

| Role | Colour | Use |
|---|---|---|
| Deep Botanical Green | `#0F4C3A` | logo, active tabs, the outline and words of the main button |
| Warm Alabaster | `#F8F7F4` | page background |
| Crisp White | `#FFFFFF` | cards, sheets, search bar, inside of buttons |
| Soft Sage | `#E8F1EE` | second buttons, tags, selected filters |
| Warm Gold | `#C99A49` | stars, cart badge, "Featured" pills, the GH badge, small trust icons |
| Soft Charcoal | `#1C2421` | headings, prices, product names, body text, footer background |
| Muted Slate | `#5C6864` | descriptions, delivery notes, weights, inactive icons |
| Warm Mist | `#E2E0DB` | 1px outlines and dividers |

Rule of thumb: 60% alabaster and white, 30% charcoal, slate and sage, 10% green and gold.

**Buttons are never filled green** (owner's choice). Every button is a rounded pill:
1. Main (one per screen or card): white inside, 2px green outline, green words. Example: "Checkout - GH₵ 300", "Book a service", "Pay now".
2. Second: soft sage inside, green words. Example: "Request shipment and pay", "Add to list".
3. Third: white, 1px mist outline, charcoal words. Example: "Just ask the price", "Message on WhatsApp".
4. Dismiss: plain slate text, no box. Example: "Cancel".

The rider and provider portals (`rider.html`, `provider.html`) use the same light palette through `css/mz-light.css`, linked last in the body so it wins over the older dark layers: one Online/Offline switch card, white bottom bar with a sage active tab, Log out in My details or More, no WhatsApp bubble over the dashboard. HQ (`admin.html`), franchise (`franchise.html`) and seller (`seller.html`) dashboards use the same file, plus `js/mz-light.js`. Their popups (Get the app, pay, LZ dialogs), the slide-out site menu and the bottom bar are light too, with outlined buttons. When a franchise or seller picks its own colours (`js/mz-theme.js`), `mz-light.js` adds `mz-custom` to the page and the light theme steps aside, so the chosen colours win; their buttons are outlined in their own colour. The front door (`index.html`) keeps its black design.

## Layout

- Every screen is light (alabaster page, white cards), except the front door and the franchise sign-in card.
- Content sits in rounded cards (radius 16-22px). Rows are label left, value right.
- Phones: white bottom tab bar, 4-5 tabs, icon + label. Active tab = sage rounded pill with green text and icon.
- Larger screens: white side menu and top menu, same sage selected item with green text.
- Tap targets are at least 48px high. Body text at least 15px.
- The WhatsApp floating button is for public pages only. Do not show it over a logged-in dashboard.

## Type

- Serif (Georgia) for the MOZLYT wordmark and big headings.
- System sans-serif for everything else. No other fonts.

## Words and messages

- Dialogs, lists and notices use `LZ.ui` (see `ui-standard.md`). No browser pop-ups, no native dropdowns.
- Short plain sentences. Name the action on the button ("Delete", "Send problem"), cancel is "Go back".
- Page titles name the app: "MOZLYT Rider", "MOZLYT HQ", never another brand.
- Error and fallback pages offer "Try again" and "Go to the shop".

## Emails and messages to customers

Logo on top, MOZLYT green header or button, plain short text, footer with "MOZLYT" and the support WhatsApp. Same wording rules as above.

## Checklist before a pull request

1. Only colours from the set above; green is the only action colour; no navy, no brown tones.
2. Mobile screenshot of the changed screen looks right.
3. No `alert`, `confirm`, `prompt` or native `<select>` list.
4. `node --test tests/*.test.mjs` passes; `CACHE` in `sw.js` bumped.

## Why the colours are set explicitly

Samsung Browser darkens pages on its own, which turned the bright green into a deep forest green. The owner prefers the deep green, so it is now the real colour in `css/mz-nav.css`, and the file declares `color-scheme: dark`. Chrome and Samsung Browser now show the same thing. Change navigation colours only in that file.
