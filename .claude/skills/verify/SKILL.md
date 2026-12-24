---
name: verify
description: Check the meww.ac site in a real browser before a commit. Serves the repo with clean URLs like production, opens every page at 390px and 1440px, and fails on console errors, broken internal links, missing images, horizontal overflow or a changed logo. Use before every commit that touches the site, and after any fix.
---

# Verify the site

Run from the repo root:

```
node .claude/skills/verify/verify.mjs
```

Needs Node 22 or later, git, and Chrome or Edge. The first run installs
`playwright-core` in a tools folder outside the repo.

## Options

- `--no-external`: skip the external link checks (offline work).
- `--root <folder>`: check another checkout of the site.

## Fails on

- Console errors and uncaught page errors.
- Internal links, anchors and social images that do not resolve, and
  placeholder links (`href="#"`).
- Images or other local files that do not load. Names are case sensitive,
  as on Vercel, even when run on Windows.
- Content past the edge of the screen, or a page that scrolls sideways.
- A logo whose SHA-256 differs from the approved one.

## Warns on

- External links or external files that fail. Some sites, such as LinkedIn,
  refuse automated checks, so open those by hand.
- Decoration past the edge that the page already hides.
- Page files that git does not track yet.

## Reading the result

- Exit code 0 is a pass, 1 is a failed check, 2 means the check could not run.
- The last lines give the folder with the screenshots and `report.json`. Look
  at the screenshots: a pass does not prove that a page looks right.
- Everything is saved in `%LOCALAPPDATA%\meww-verify` on Windows, or
  `~/.cache/meww-verify` elsewhere. Never copy it into the repo.
- Never change the logo hash or loosen a check to get a pass.
- After two failed attempts at the same defect, stop and report.
