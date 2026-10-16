# custom phone case

Next.js (App Router) + React + Tailwind CSS project.

## Development Server

Run `pnpm dev` — Next.js dev server on port 8443 (`next dev -p 8443`).

- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/app/layout.tsx` - Root layout: `<html lang="ru">`, metadata, fonts via `next/font/google`, imports `globals.css`
- `src/app/page.tsx` - Home page; composes section components (hidden sections are kept commented out here)
- `src/app/globals.css` - Tailwind CSS v4 import, CSS variables (colors, fonts), base element styles and shared utilities (`.paper-panel`, `.mini-kicker`)
- `src/components/<Name>/<Name>.tsx` + `<Name>.css` - One folder per component; each component imports its own CSS file (including its media queries)
- `src/components/Button/` - Shared UI-kit button: props `color`, `size` (`sm`/`md`/`lg`/`icon`), `fullWidth`, `iconStart`/`iconEnd`, `href` (renders a `next/link`). Base styles and sizes in `Button.css`, color variants in `Button.colors.css`. Use it for all button-looking buttons
- `src/components/PageLayout/` - Wrapper for every page: `Header`, content width (`--page-width` in `globals.css`), bottom `end` = `footer` / `backTop` / `none`. New pages must use it instead of their own `<main>`
- `src/app/prices/page.tsx` - Prices page (`/prices`): `Services`, `Levels`, `PriceTable`; data in `src/data/prices.ts`
- `src/app/faq/page.tsx` - FAQ page (`/faq`): `FaqList` (topics + native `<details>`); questions in `src/data/faq.ts` (answers are placeholders)
- `src/app/ui-kit/page.tsx` - Showcase page (`/ui-kit`) with all Button variants
- `src/app/portfolio/page.tsx` - Portfolio page (`/portfolio`): `Hero`, 3×3 `Gallery` (pages of 9) with likes and a zoomable `Lightbox`, `MascotBanner`
- `src/app/order/page.tsx` - Order form page (`/order`), target of all "заказ / написать нам" buttons; shows the design added from the constructor
- `src/app/constructor/page.tsx` - Case constructor (`/constructor`, mockup `constructor-page.png`)
- `src/components/Constructor/` - Constructor UI: phone size, camera cutout, image upload (file / drag&drop / Ctrl+V), transform tools, undo/redo, variants, PNG export, add to order
- `src/components/CaseCanvas/` - SVG case editor (units = mm): drag, corner resize (Shift = free), rotate handle (Shift = 15°), draggable camera cutout (`CAMERA_ID`), case frame thickness, images masked by the inner frame area minus camera cutout; `exportCasePng`. Non-interactive mode for thumbnails
- `src/lib/caseDesign.ts` - Design model (`PhoneSize`, `Camera`, `Layer`), phone/camera presets, image loading, localStorage for variants and order design
- `src/components/NumberField/`, `src/components/RangeField/`, `src/components/StepCard/` - mm input field, labelled slider and numbered panel card
- Design mockups: `main-page.jpg`, `portfolio-page.jpg`, `mascot.jpg` (character sheet), `price-page.jpg` in the repo root
- `src/components/Mascot/` - Mascot (Мышка-Художница) image by `pose`; PNGs in `public/mascot/` are cut from `mascot.jpg`
- `src/components/Hero/` - Reusable blue page header: `title`, `mascot` pose, speech `bubble`, text as children
- `src/components/MascotBanner/` - Lavender banner with mascot, text and an action button (`inline` puts the button on the right)
- `src/components/Icon/` - Inline SVG icon set (`name` prop)
- `src/data/portfolio.ts` - Portfolio items; set `src` (path in `public/`) to show a real photo instead of the placeholder. Current photos in `public/portfolio/` are low-res crops from the mockup
- `src/lib/asset.ts` - Prefix `public/` paths with basePath for `next/image`
- `src/lib/useLikes.ts` - Visitor likes, stored in localStorage (no backend yet)
- `src/components/Header/Header.tsx` - Nav uses `next/link`; pages as paths, home sections as `/#id`; active page gets `aria-current="page"`
- `src/lib/scrollTo.ts` - Smooth scroll helper (client-only)
- `tests/*.spec.ts` + `playwright.config.ts` - Playwright e2e tests (`pnpm test`, projects `desktop` and `mobile`); reuse a running `pnpm dev` or start it
- `next.config.ts` - Next.js config (`basePath` from `PUBLIC_URL`)
- `postcss.config.mjs` - Tailwind CSS v4 via `@tailwindcss/postcss`
- `package.json` - Dependencies and the dev, build, start, and formatting scripts
- `.mise.toml` - Toolchain versions for Node.js and pnpm

Components not currently rendered: `Prices`, `Customizer`, `Timeline`, `Faq`, `AccountNote`, `MouseGuide`. Header items and quest buttons without `href` are sections that don't exist yet.

## Dependencies

- Runtime: Next.js 16, React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/postcss` plugin
- Build tooling: TypeScript 5.7
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through `@tailwindcss/postcss` configured in `postcss.config.mjs`. `src/app/globals.css` imports Tailwind with `@import "tailwindcss";`. Component styles live in plain CSS files next to their components and are imported from the component file. Put global CSS, variables or Tailwind v4 theme customization in `src/app/globals.css`.

Fonts (Neucha, Nunito) are loaded with `next/font/google` in `src/app/layout.tsx` and exposed as `--font-neucha` / `--font-nunito`, used by the `--sketch` / `--body` variables.

## Code quality

- Components that use state, effects or event handlers must start with `"use client";`.
- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.

## Tests

- Run `pnpm test` (Playwright) after changes.
- If a test fails, fix the code, not the test. Before changing, skipping or deleting a failing test, ask the user for permission and wait for an explicit yes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
