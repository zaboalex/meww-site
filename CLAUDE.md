# meww-site

Static site for meww.ac. HTML, CSS and JS, no build step.
Every merge to `main` deploys to production through Vercel.
This repo is public. Write every file as if anyone can read it.

## Hard rules

- Never push to `main`. Work on a branch and open a pull request. Only the
  owner merges.
- Never rewrite, re-encode or regenerate the base64 PNG logo in `index.html`
  (`img` with class `emblem-logo`). Make surgical edits around it only.
- No framework and no build step unless the owner asks.
- English and French versions of an article change together.
- After two failed attempts at the same fix, stop and report.
- Run the `verify` skill before every commit that touches the site.
- No secrets, client names or case data.
- No em dashes or en dashes in new copy. Leave published text alone.

## Pages

| URL | File | Language |
|---|---|---|
| `/` | `index.html` | EN |
| `/blabla` | `blabla.html` (journal index) | EN |
| `/mewwttv` | `mewwttv.html` | EN |
| `/the-club-is-dead` | `the-club-is-dead.html` | EN |
| `/le-club-est-mort` | `le-club-est-mort.html` | FR |
| `/the-ones-who-walked-out-of-the-fire` | same name | EN |
| `/ceux-qui-sont-sortis-du-feu` | same name | FR |
| `/the-continent-that-cannot-wait` | same name | EN and FR |

- Two articles have one file per language.
- `the-continent-that-cannot-wait.html` holds both languages. English is the
  markup. French is the `FR` object in its script, matched by position, so a
  paragraph added or removed in one must be added or removed in the other.

## Working here

- `vercel.json` sets clean URLs. Link to `/blabla`, never `/blabla.html`.
- File names are case sensitive in production.
- Each page has its own `<style>` block. `index.html` also loads
  `meww-v2.css` and `meww-v2.js`, which change how it looks after load.
- `.vercelignore` keeps `CLAUDE.md`, `docs/` and `.claude/` off the live
  site. Add any new non-site file to it.
- To read `index.html`, hide the long base64 line first.
- Check: `node .claude/skills/verify/verify.mjs`

## More

- `docs/PRODUCT.md`: what the site is for
- `docs/DESIGN.md`: colours, type and patterns in use
- `docs/SECURITY.md`: what is exposed and how changes ship
