# Design

Written from the code. Anything not proven by the code is marked TO CONFIRM.

## Three looks

| Look | Pages | Background | Accent |
|---|---|---|---|
| Dark | home, journal, M3wwTTv, Continent | `#060606` | gold `#c9a84c` |
| Paper | Club (EN and FR) | `#f5f1ea` | oxblood `#6b0f1a` |
| White | Fire (EN and FR) | `#ffffff` | bronze `#8a6d3b` |

M3wwTTv also uses Kick green, `#53fc18`, on the watch card.
TO CONFIRM: each essay has its own look on purpose.

## Type (Google Fonts)

- Dark: Cormorant Garamond, Outfit, IBM Plex Mono. The home page title uses
  Pixelify Sans, loaded from `meww-v2.css`.
- Paper: Fraunces, Inter, JetBrains Mono.
- White: Cormorant Garamond and EB Garamond.
- Small labels are uppercase with wide letter spacing.

## Patterns

- Film grain over the page, as an inline SVG.
- A thin loading bar, then content that fades up on scroll.
- Hairline borders, thin vertical dividers and soft gold glows.
- Frosted glass panels on the home page and the Continent hero.
- A language switch at the top right of the Club and Continent essays.

## Home page layers

`index.html` has a base style. `meww-v2.css` and `meww-v2.js` then add the
background photo, glass cards, a scroll bar and the "Signal active" label.
Comments in both files say they load only on a preview page. That is out of
date: the live home page loads them.

## Layout

- Main breakpoints: 900px and 600px (home, M3wwTTv), 768px (Club), 640px
  (journal, Fire), 560px and 480px (Continent).
- Check every change at 390px and 1440px with the `verify` skill.
- A glow wider than a phone must sit in a section that clips it, or phones
  zoom the whole page out.

## Assets

- The logo is a base64 PNG inside `index.html`. Do not touch it.
- `favicon.ico` was made from that logo. TO CONFIRM: final icon artwork.
- TO CONFIRM: rights and sources for the photos and painted images.
- Reduced motion is respected only on the Continent essay.
  TO CONFIRM: whether to extend it to the other pages.
