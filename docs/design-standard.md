# MOZLYT design standard

One look for every MOZLYT screen. Read this with `docs/ui-standard.md` before changing any page.

## Colours (one job each)

| Job | Colour | Use |
|---|---|---|
| Action / brand | MOZLYT green `#1F9D6B` (dark `#157650`, light `#3ddc97`) | buttons and confirmations |
| Navigation bars | Deep forest green `#013b09` to `#022e0b`, line `#085022` | top menu, side menu, bottom tab bar (all in `css/mz-nav.css`) |
| Selected tab | Grey `#4a4a4a` with mint `#acfce1` text and icons | the active item in any menu or tab bar |
| Highlight | Gold `#F2B134` | small things only: the GH badge, ratings, money totals |
| Danger | Red `#E5533D` | delete, cancel, problems |
| Dark base | `#0a0a0c` page, `#0b1016` cards, `#1f2a36` lines | all logged-in apps |
| Text on dark | `#ffffff`, muted `#9fb0c3` | no warm/brown off-whites |
| Light base (public pages only) | see the palette under Public pages | home, blog, shop |

Never use the Lytmoz browns or oranges (`#2a2118`, `#4a3a2b`, `#c98b66`, `#d99a73`, `#cfc8bd`, `#e6e1d8`) inside MOZLYT.
Never use MOZLYT green as the main colour inside Lytmoz. Each brand keeps its own colour.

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

- Logged-in apps are dark. Public pages stay white.
- Content sits in rounded cards (radius 16-22px). Rows are label left, value right.
- Phones: forest-green bottom tab bar, 4-5 tabs, icon + label. Active tab = grey rounded pill with mint text and icon.
- Larger screens: forest-green side menu and top menu, same grey selected item with mint text.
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

1. Green is the only action colour; no brown tones.
2. Mobile screenshot of the changed screen looks right in dark mode.
3. No `alert`, `confirm`, `prompt` or native `<select>` list.
4. `node --test tests/*.test.mjs` passes; `CACHE` in `sw.js` bumped.

## Why the colours are set explicitly

Samsung Browser darkens pages on its own, which turned the bright green into a deep forest green. The owner prefers the deep green, so it is now the real colour in `css/mz-nav.css`, and the file declares `color-scheme: dark`. Chrome and Samsung Browser now show the same thing. Change navigation colours only in that file.
