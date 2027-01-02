# RatteArt — hand-painted phone cases

Next.js (App Router) + React + plain CSS + Payload CMS 3 (PostgreSQL). The repo is public. Domain terms are in `GLOSSARY.md`: use them in UI texts, comments and docs.

Details live in comments at the top of each module: read them before changing it.

## Read first

- `docs/pages.md` — adding a public page; changing SEO, link previews, JSON-LD or Live Preview
- `docs/constructor.md` — touching `/constructor`, `CaseEditor`, `CasePreview`, `CaseArt` or `src/lib/caseDesign.ts`
- `docs/deploy.md` — production server, release («Релиз»), rollback, backups
- `docs/roadmap.md` — the plan; tick an item when it is done

## Commands

- First run: `docker compose up -d` (PostgreSQL on port 5433), `cp .env.example .env`, `pnpm seed` (fills only empty collections). Then `pnpm dev`, port 8443 (`DEV_PORT` overrides it, for Playwright too).
- After changes: `pnpm lint` (0 errors), `pnpm typecheck`, `pnpm test:unit`, and the e2e specs of the pages you touched (`pnpm test tests/prices.spec.ts`). CI runs the full e2e suite.
- Run Playwright with `NO_PROXY=localhost,127.0.0.1,::1`. Otherwise `HTTP_PROXY` hides the running dev server and the run dies with `EADDRINUSE`.
- Production image, after `git lfs pull`: `docker build --build-arg GIT_SHA=<sha> -t <tag> .`, then `pnpm test:image <tag> <sha>`. Run it when you change `Dockerfile`, startup code or migrations: no other check runs production code.

## Map

- `src/app/(site)/` — public site: pages, root layout, `globals.css` (CSS variables)
- `src/app/(payload)/` — Payload admin and REST API, generated: `pnpm generate:importmap`
- `src/app/global-not-found.tsx` — the only 404: site and admin have separate root layouts
- `src/payload.config.ts`, `src/collections/`, `src/globals/`, `src/access.ts` — CMS schema and access rules
- `src/payload-types.ts` — generated: `pnpm generate:types`
- `src/migrations/` — generated database migrations
- `src/instrumentation-node.ts` — production start: settings, migrations, first admin
- `src/components/<Name>/` — component with its own CSS; `/ui-kit` shows the shared ones
- `src/lib/` — logic without UI; `content.ts` is the server-only source of site content
- `src/app/(site)/order/actions.ts` — `submitOrder`, the public Server Action behind `/order`: `src/lib/orderRequest.ts` parses the form, `src/lib/placeOrder.ts` saves the order
- `tests/` — Playwright e2e; unit tests sit next to the code

## Code

- Components: default export, one folder each, importing their own CSS (media queries included). Buttons come from `src/components/Button/`.
- `PageLayout` in the site layout already renders the header, `<main>` and footer: a page returns only its content.
- CSS: win specificity by restructuring selectors, never with `!important`.
- Browser-only values (`localStorage`, `navigator`): `createBrowserStore` + `useBrowserStore` for stored data, `useBrowserValue` for read-once primitives. They replace `useEffect` + `setState` after mount.
- Site content is read from the database on every request (`dynamic = "force-dynamic"`) and reaches components via props. Keep `unstable_cache` out: after a restart it served stale data from `.next/cache`.
- Fix lint and type errors in the code. Disabling a lint rule needs a comment with the reason; `typescript.ignoreBuildErrors` stays off.
- A new file or directory the build needs goes into `.dockerignore`, which is an allowlist.

## Personal data

- Operator name, INN and email live only in the `operator` global: keep them out of code, tests and seed.
- Webvisor records the screen. Anything showing what a visitor typed or uploaded (file names and attributes too) gets `ym-hide-content`; inputs also get `ym-disable-keys`.
- Everything sent to Metrika goes through `send()` in `src/lib/analyticsCounter.ts`, which checks consent. Goals are the `goals.*` functions and take no free text.
- When the meaning of the analytics banner or `/cookies` changes, bump `ANALYTICS_CONSENT_VERSION`. List every new browser storage key in `/cookies`, section 5.

## Database migrations

- A schema change (collection, global, field) ships with its migration in the same PR: `pnpm payload migrate:create <name>`, review the SQL, commit all of `src/migrations/`.
- Forward only: fix a released migration with a new one. Removing or renaming a column takes two releases (add the new one and stop using the old, then drop it), because the previous image must work with the new schema.
- Dev pushes the schema to the local database by itself (`DB_PUSH=false` turns that off). `pnpm payload migrate` is only for a clean or migration-built database: on a pushed one it risks data loss.

## Tests

- If a test fails, fix the code. Before changing, skipping or deleting a failing test, ask the user and wait for an explicit yes.
- Specs import `test` and `expect` from `./fixtures`, not `@playwright/test`. A context from `browser.newContext()` needs `prepareAnalytics(context)`.
- Name every test order and product with the `E2E ` prefix: cleanup finds leftovers by it.
- `tests/analytics.spec.ts` and `tests/goals.spec.ts` need the fake counter: start the dev server with `pnpm dev:test`. If a plain `pnpm dev` is running, ask the user to stop it.
- One Playwright run per database at a time: cleanup deletes every `E2E ` record, including those of another run.
- A test that edits a global calls `await keepGlobal(slug)` first: the fixture restores it even after a timeout.
- Code whose point is the database (transactions, locks) is tested in `*.integration.test.ts`: `pnpm test:integration` runs them against PostgreSQL in a separate `<database>_test`, which it wipes first.
- Canvas and image encoding tests are `*.browser.test.ts` (needs `pnpm exec playwright install webkit`); other unit tests are `*.test.ts`. Add a newly tested pure module to `mutate` in `stryker.config.mjs`.

## Git

- Branch off `dev` and open PRs into `dev`. Only the owner merges `dev` → `master`, and that merge is a production release. PRs are merged with a merge commit.
- Before writing a commit message or PR title, read `docs/commits.md`. In short: Conventional Commits in English, lines up to 100 characters, no `Co-Authored-By` for AI assistants.
- Write every PR body by invoking the `mattpocock-skills:pr` skill, before `gh pr create`.
- Hooks format, lint and test: fix what they report instead of using `--no-verify`.
- CI job names are required checks in `.github/rulesets/`: rename both together. Pin Actions to commit SHAs. CI logs are public: keep the deploy webhook URL and token out of them.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
