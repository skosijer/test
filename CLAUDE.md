# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Next.js 16 — not the version you know

This project uses Next.js 16.2.6, which has breaking changes vs. older versions. Before writing Next.js-specific code (routing, data fetching, caching, etc.), read the relevant guide in `node_modules/next/dist/docs/` and heed deprecation notices.

## Commands

Use **pnpm** (not npm/yarn).

- `pnpm dev` — dev server
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm lint` — ESLint (flat config)
- `pnpm format` — Prettier on all `.ts`/`.tsx`
- `pnpm build` — production build

After making changes, run `pnpm typecheck` and `pnpm lint`. Use `/preflight` for a full pre-push check (typecheck + lint + build).

There is no test framework set up.

## UI components

- shadcn/ui: add components with `npx shadcn@latest add [component]`, then import from `@/components/ui/[component]`. Config lives in `components.json` (style: radix-nova, RSC enabled).
- Tailwind CSS v4 (`@import "tailwindcss"` syntax, design tokens as CSS variables in `app/globals.css`) — not v3 config conventions.
- Use the `cn()` helper from `@/lib/utils` for conditional classes.

## Code style

- Prettier: no semicolons, double quotes, 2-space indent — a hook auto-formats files after every edit, so don't hand-format.
- Path alias: `@/*` maps to the project root.

## Git workflow

- Feature branches merged via PRs; don't commit directly to main.
- Conventional commit messages (`feat:`, `fix:`, `chore:`, …).
