# Security

Written from the code. Anything not proven by the code is marked TO CONFIRM.

## What is exposed

- Static files only. No server code, database, login, cookies or API keys.
- The repo is public, and so is its full history. Deleting a file later does
  not remove it from the history.
- The contact email address is public on the site.

## Never commit

- Keys, tokens, passwords or `.env` files.
- Client names, case numbers, files or private messages.
- Private plans or notes. Use neutral commit messages too.

If a secret gets in: revoke it first, then clean up. Removing it from the
code is not enough.

## How changes ship

1. Work on a branch and run the `verify` skill.
2. Open a pull request and check the Vercel preview.
3. The owner merges. The merge deploys to production.
4. To undo, use the rollback in Vercel or revert the merge.

- `.claude/settings.json` asks before a push or a pull request command. It
  blocks force pushes, pushes to `main` and merges in their usual forms.
- Those rules guide Claude Code only, and they match text. GitHub branch
  protection is the real lock. TO CONFIRM: turn it on for `main`.
- `.vercelignore` keeps working files off meww.ac. They stay visible on
  GitHub.
- TO CONFIRM: who has access to the GitHub repo, Vercel and the domain.

## Outside services

- Google Fonts loads on every page, so Google receives visitor IP addresses.
  TO CONFIRM: acceptable under Quebec privacy rules (Law 25).
- The contact form opens the visitor's email app. The site stores nothing.
- Vercel hosts the site and may keep access logs.

## Headers

- Vercel sends HSTS. The repo sets no other security headers.
- A content security policy would need to allow the inline styles and
  scripts, the button's inline handler, `data:` images and Google Fonts.
- TO CONFIRM: whether to add one.
