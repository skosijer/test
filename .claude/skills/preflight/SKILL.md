---
name: preflight
description: Run the full pre-push check for this repo — typecheck, lint, and production build — and report any failures. Use before pushing a branch or opening a PR.
---

Run these checks in order from the repo root, stopping early only if a step fails in a way that makes later steps meaningless (e.g., typecheck errors will usually also fail the build — still run lint, but you may skip the build and say why):

1. `pnpm typecheck`
2. `pnpm lint`
3. `pnpm build`

Then report:
- If everything passes: a one-line all-clear.
- If anything fails: each failing step with the relevant error excerpt (file:line), and a short assessment of what needs fixing. Do not fix anything unless the user asks.
