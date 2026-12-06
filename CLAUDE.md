# Project instructions — Périclès Initiative

An encyclopedia for a fictional universe, in the shape of an alternative Wikipedia: pages for
characters, places, events, organisations, objects and concepts, a category system, links between
pages with backlinks and red links, a dashboard, and a fictional live feed whose items can point at a
detailed page.

Three constraints shape every decision in this repository:

- **No authentication.** There is no notion of user, role or session. Anyone reaching the site can
  read and edit.
- **No database, for now.** All content lives in the browser's `localStorage`, in the `pericles:overlay`
  key. There is no seed file: a fresh browser starts from an empty wiki. This is expected to change,
  once a real backend exists to feed the seed instead.
- **Statically generated.** The build produces plain HTML files plus a SPA fallback. There is no
  server at runtime, so the site can never write its own data. Editing happens in the browser and is
  exported as JSON that a human commits.

When a proposed feature conflicts with one of these three, say so instead of quietly introducing a
backend, a build step that writes into `static/`, or an authentication shim.

## Product and design records

Two documents describe what the code alone cannot, and both are read before any change to what a
reader sees or does:

- [`docs/PRODUCT.md`](docs/PRODUCT.md): who the wiki is for, what it is for, its principles and its
  brand commitments.
- [`docs/DESIGN.md`](docs/DESIGN.md): the visual system as it ships, palette, type, components and
  the rules each of them follows.

A change that contradicts one of them updates it in the same commit, like the architecture diagram
below. A new colour role, font, shared component class, layout pattern or control style belongs in
`DESIGN.md`; a new audience, capability, constraint or principle in `PRODUCT.md`. A record that
drifts from the code is worse than none, for the same reason as a stale comment.

## Stack

SvelteKit 3 with Svelte 5 runes, TypeScript, `adapter-static`, Tailwind CSS 4, `flowbite-svelte` for
the interface components, `@lucide/svelte` for the icons, `marked` for rendering Markdown,
`@milkdown/crepe` for authoring it, `@faker-js/faker` for the invented names the editor offers,
`cuelume` for the optional interface sounds. No charting library: the two dashboard charts are laid out with the grid, as explained under Flowbite
below.

Both Crepe and Faker are imported dynamically, and Faker per locale: they are the two heavy things
this site installs, roughly two hundred and forty and a hundred and fifty kilobytes gzipped, and
neither belongs on the path of a reader who only reads. Anything of that order follows the same
rule, or does not come in at all. `cuelume` is far lighter, about nine kilobytes, but it follows the
same rule for the same reason: `SoundStore` imports it only once a reader has turned sound on, or is
looking at the choice on `/settings`.

Tooling is ESLint with a flat config (`typescript-eslint` strict and stylistic, `@stylistic`,
`eslint-plugin-svelte`), Prettier with `prettier-plugin-svelte`, and commitlint on the conventional
preset. There is **no unit test runner**: the type check, the static build and the Playwright suite
are what proves a change, and the pipeline itself lives outside of this repository.

Husky enforces all of it, so a mistake here fails a commit rather than a review:

- `pre-commit` runs `lint-staged`, which is `eslint --fix` on every staged `.js`, `.ts` and `.svelte`
  file. Expect your staged files to come back reformatted.
- `commit-msg` runs commitlint, so a message off the convention is rejected outright.
- `pre-push` runs `npm run build`, so a push cannot carry a broken build.

## Language

- Code, comments, JSDoc, commit messages and this file are written in **English**.
- Everything the reader sees goes through the Paraglide message catalogue, in French and in English:
  page copy, labels, button text, error messages, `aria-label`, `alt` text. The catalogue lives in
  `locales/en.json` (the base locale) and `locales/fr.json`, compiled by `@inlang/paraglide-js` into
  `src/lib/locales/` (generated, gitignored, never edited by hand). A component calls its strings
  through `import * as m from "#lib/locales/messages.js"`, never an inline literal.
- Message ids are `snake_case`, namespaced by the area that owns them (`nav_wiki`,
  `dashboard_stat_words`, `common_cancel` for text repeated verbatim across several places). A string
  built around interpolated data, `{ "categories_title": "Catégories · {universe}" }`, keeps only its
  static fragments in the pattern; `wiki.meta.universe` itself is never translated, it is reader
  authored content passed in as a parameter.
- Two states of the same control (a toggle reading differently in each direction) are two separate
  messages, not one message with a boolean parameter: keep the ternary in the component, call a
  different message function in each branch.
- Counted nouns do not use ICU plural syntax: the message-format plugin backing the catalogue only
  parses `{paramName}` interpolation, not `{count, plural, ...}` blocks. Every counted noun is instead
  written as a pair of messages, `..._one` and `..._other`, chosen by `pluralize()` in
  `src/lib/utilities/plural.ts`, which asks `Intl.PluralRules` for the right CLDR category per locale.
  French and English disagree on where the singular ends, «0 fiche» against "0 entries", which is
  exactly what this sidesteps.
- The locale is chosen by `strategy: [ "localStorage", "preferredLanguage", "baseLocale" ]` in
  `vite.config.ts`, under the `pericles:locale` key, namespaced like every other key this application
  writes to `localStorage`. A reader can also choose it explicitly from `/settings`, which calls
  `setLocale()` from `#lib/locales/runtime.js` and reloads, Paraglide's own recommended pattern for a
  manual switcher. Because the build has no runtime server, a prerendered page always bakes the base
  locale (English); the client swaps to the stored or preferred locale on hydration, which is an
  accepted flash for a statically generated, serverless site, not a defect to chase.
- `Intl.DateTimeFormat`/`Intl.RelativeTimeFormat` read the current locale through `getLocale()` from
  `#lib/locales/runtime.js` rather than a fixed tag, so date and relative-time formatting follow the
  reader's language too.
- Identifiers that end up in data are French and lowercase: `personnage`, `evenement`, `brouillon`,
  `publie`. Keep that convention when adding one; these are data values, not UI copy, and stay outside
  the message catalogue.
- Identifiers that never leave the code are English like the rest of it, even when the only thing they
  ever produce is a French or English sentence. `RemoteFailure` and `RemoteStatus` in
  `src/lib/types.ts` are the reference: nothing persists them, so `network` and `loading` are right and
  `reseau` was not.

## Content typography

These rules apply to the fiction itself, which means everything written into the wiki through the
editor, and any sample text written into components.

- **Never use an em dash or an en dash** in narrative text, summaries, infobox values or live feed
  items. Use a comma, a colon, or split the sentence.
- Use French quotation marks with their spaces, « comme ceci », not straight double quotes. The one
  exception is the demonstration wiki of `src/lib/demo.ts`, whose fiction is written in English and
  quotes it with the English curly pair; the rule against straight quotes holds there too.
- **Never use the typographic apostrophe `’`**, anywhere: not in the fiction, the demonstration wiki, the test
  fixture, the message catalogue, the specs, the comments or the docs. Write the straight apostrophe `'`. The
  one place `’` may appear is the character class of `APOSTROPHES` and `LEADING_ARTICLE` in
  `src/lib/utilities/slug.ts`, which strip it when an author types it.
- Write numbers out when the fiction reads better that way: `soixante douze heures`, not `72 h`, in
  narrative prose. Infobox values may stay numeric.

## Comments and JSDoc

- Every exported function, class member and Svelte component gets a JSDoc block, with `@param`,
  `@returns` and `@throws` where they apply.
- Any JSDoc block you author ends with `@author Claude`.
- Non exported helpers get a JSDoc block when their intent is not obvious from the name.
- Documentation lives in the JSDoc of declarations. **No inline comment** (`//`, `/* */` inside a
  body, `<!-- -->` in markup) is written beside the lines of a change or a fix to explain a choice
  of design, layout or wording: when a decision needs recording, it goes in the JSDoc of the
  enclosing function or component. The one exception is a technical trap, a line that looks wrong
  and would be "fixed" into a bug without its comment. Reference example, from
  `src/routes/+layout.svelte`: effects do not run while prerendering, which is why the dataset is
  also installed synchronously. Specs keep the comments narrating their journey.

## Prefer arrow functions

Use `const name = (args): Return => ...` for every standalone function. Class methods keep the
regular method syntax. Do not use `function` declarations.

## Clarity over shortcuts

Extract intermediate values into named constants rather than nesting expressions, even short ones.
A named boolean beats a clever condition. Regular expressions live in a named module level constant
with a comment, never inline inside a call.

## Code style

- Four spaces for indentation, LF line endings, final newline, 120 column limit. `.editorconfig`
  states it, ESLint enforces the indentation and Prettier reads the column limit from there.
- **Double quotes everywhere**, in TypeScript as in markup attributes. `@stylistic/quotes` is set to
  double, so single quotes are an error, not a preference.
- Spacing rules that make this codebase look unusual are all enforced, and worth writing by hand
  rather than discovering through a failed commit: spaces inside parentheses, `( value )`, inside
  array brackets, `[ "a", "b" ]`, inside computed properties, `record[ key ]`, and inside template
  expressions, `${ value }`. Braces follow Allman style, on their own line. No trailing comma, ever.
  Semicolons always.
- **Imports form a staircase**: one block with no blank line inside, ordered from the shortest
  statement to the longest, whatever the module they come from, type imports included. A
  side effect import, `import "../app.css";`, stays at the top of the block, since its position is
  what decides when it runs, and an import spanning several lines comes last. Two statements of the
  same length keep the order they had. Nothing enforces it, so keep it by hand when adding one.
- Before considering work finished, run:

```bash
npm run check
```

- For anything touching rendering, routing or the dataset, also run:

```bash
npm run build
```

- For anything touching what a reader sees or does, also run:

```bash
npm run test
```

The static build is the real test of the pipeline: it exercises prerendering, which is where Markdown
rendering, the link graph and the crawler actually get proven. Playwright is the real test of the
behaviour. These three commands are the whole safety net.

- Spelling is checked by cSpell over the message catalogue in `locales/` only, on push and in CI. A new word it trips on goes in `.cspell.json`:

```bash
npm run check-spell
```

- To see what the pre-commit hook will say, without committing:

```bash
npm run lint
```

- `npm run format` runs Prettier over the whole codebase. Reach for it on a file you rewrote, not on
  a two line edit: it touches everything it disagrees with and drowns the real change in the diff.

## Review your own change before calling it finished

The three commands prove the change runs. They prove nothing about what it leaves behind, so reread
the diff yourself and answer each of these. This is not a release checklist, it belongs to every
change, however small.

- **Dead code.** Anything the change orphaned goes with it: a helper nothing calls any more, a store
  member no component reads, a CSS class no markup carries, an export used only inside its own
  module, a type nothing annotates, a branch that can no longer be reached. An `export` is an
  assertion that something outside needs it; when nothing does, drop the keyword rather than the
  declaration. The seed of `WikiStore` is the one deliberate exception: it is the documented hook a
  future backend feeds, and the code handling it stays even though the seed is always empty today.
- **Duplication.** A literal list repeated beside the config that already declares it, a plural
  written by hand where `plural` and `counted` exist, a colour or an icon spelled out where
  `src/lib/config/` holds it. Two copies drift; one of them is always the wrong one first.
- **Comments.** No inline comment added by the change, unless it guards a technical trap; a
  decision goes in a JSDoc. Delete the ones restating what the line below already says, and the
  commented out code nobody dares remove. A comment that would still be true if the code changed underneath it is worse
  than none.
- **Accessibility.** Every interactive control has an accessible name, in French, and Flowbite gives
  its own in English. A control the pointer can reach, the keyboard reaches too. Anything that
  scrolls is reachable without a mouse. `tests/e2e/accessibility.spec.ts` runs axe over every page on
  both viewports, and a new page belongs in its list.
- **Performance.** Prefer one pass over the corpus to one pass per type, per category and per page,
  as `computeStats` and `analyzeBody` do. Watch what a listing recomputes per card, and what an
  effect re-runs on every keystroke. Nothing new is added to the bundle without weighing it: a
  library that costs more than the rest of the application put together does not stay, which is how
  ApexCharts left.
- **Tests.** A change touching what a reader sees or does updates its spec in the same commit. A
  spec that asserts nothing the components could break, duplicates the case above it, or only proves
  the framework works, is deleted rather than kept for the count.

## Audit a large change for security and performance

Every large change, meaning a new feature, a new route, a new dependency, or anything touching the
Markdown pipeline, the dataset normalisation, the import and export, the remote backup or the
storage, ends with a read only audit of what it touched, reported before the work is called finished.
The checklist above covers the small, per line questions; this one asks what the change opens up.

- **Untrusted input.** An imported file, a remote snapshot and a pasted body are untrusted. Follow
  each of them to where it is drawn: every `{@html}`, every `href` and `src`, every key written to
  `localStorage`. Anything reaching `{@html}` goes through `sanitizeHtml`, and `tests/e2e/article.spec.ts`
  holds the hostile body spec to extend when a new tag, attribute or render path appears.
- **Secrets.** `pericles:remote` holds the API secret and the S3 keys in clear, which is inherent to a
  site with no server. A change must not widen who can read them, log them, put them in a url, or send
  them over anything but `https:` (`isSecureEndpoint` in `src/lib/utilities/url.ts`).
- **Third party code.** A new script, font, image or request to another origin is named in the
  report with what it receives. Analytics and session recording stay off the editing routes.
- **Dependencies.** Run `npm audit --omit=dev` and report the result. Development only advisories are
  listed and left alone unless the fix is a patch bump.
- **Cost.** Compare the chunks of `npm run build` with the previous build, and name anything lazy that
  became eager. Look at what a mutation serialises: `WikiStore.persist` writes the whole overlay, base64
  images included, to a roughly five megabyte quota.
- **Method.** Prove a finding through the real pipeline, with a Playwright spec or the build, never on a
  copy of a regular expression: `marked` already escapes much of what a copy lets through, so a
  finding is not reported as confirmed until it has run end to end. Report each one with its severity,
  what is proven and what is only suspected.

The report goes in the reply, one finding per line. A fix is a commit of its own, apart from the
change that raised it, and is made only when asked.

Two rules with no exception, because both hide the very thing these questions look for:

- **No suppression comment.** No `svelte-ignore`, no `eslint-disable`, no `@ts-ignore`, no
  `@ts-expect-error`, and no rule switched off in a config to the same end. A warning is a
  description of the markup or of the types; the fix is to change what is being described. When a
  rule genuinely does not apply, the shape of the code is what has to say so: the search palette
  makes its hits real buttons rather than silencing the click handler warning, and the activity chart
  lays its columns down on a phone rather than silencing the tab stop warning. The single
  `@ts-expect-error` in `vite.config.ts` predates this and covers an adapter option the types do
  not know; it is not a precedent.
- **No test mode in `src/`.** Nothing in the application knows the suite exists: no seed file, no
  build flag, no branch taken only under test. `src/lib/demo.ts` is not that: it is content a reader
  asks for by pressing a button on `/data`, never something the application installs on its own,
  and the suite keeps its own separate wiki in `tests/e2e/utilities/dataset.ts`. The two never share a
  dataset, and neither knows the other exists.

## Data rules

- The `localStorage` overlay is the **only** source of content for now. `WikiStore`
  (`src/lib/state/wiki.svelte.ts`) still merges it over a `seed`, kept for the day a real backend
  feeds one, but that seed is always empty today: nothing ships a JSON file to seed the wiki from,
  the end to end suite included, which writes the overlay itself. Application code never writes
  anywhere else. Import and export from `/data` are how content moves between browsers or gets
  backed up, until a backend replaces that, and the demonstration content of `/data` is a third
  caller of that same import.
- Everything installed into the store, seed or overlay, goes through `normalizeDataset` /
  `normalizeOverlay` in `src/lib/utilities/dataset.ts`. Both a missing seed and a missing overlay key
  must degrade into an empty, valid dataset, never throw. When you add a field to a type in
  `src/lib/types.ts`, add its normalisation in the same commit.
- **The demonstration dataset follows the shape of the data.** `src/lib/demo.ts` is a complete
  `Dataset` written by hand, offered from `/data` and installed through `importDataset`, the same
  path a restored backup takes. It is not a seed: `WikiStore` still merges an always empty one, and
  nothing is installed until a reader presses the button. Its fiction is written in English, so the
  panel switches the interface to English with it rather than framing English pages in French labels;
  the reader may switch back, and the fiction stays as authored, like any other page of a wiki. Because it states every field rather than
  letting normalisation fill them in, **any change to the contracts of `src/lib/types.ts` updates it
  in the same commit**: a new field gets a plausible value on the pages that would carry it, a renamed
  one is renamed there too, a removed one leaves. Normalisation would paper over a stale dataset
  rather than fail, so nothing but reading this file catches the drift, and a demonstration that
  quietly stopped showing a feature is worse than none. The same commit also revisits what the
  dashboard reads from it: the corpus is dimensioned so every panel has something to show, red links
  included, and a page added or removed moves those figures. The panel offering it is deliberately
  left out of the Playwright suite: `importDataset` is already covered through the file import of
  `data.spec.ts` and the snapshot of `remote-backup.spec.ts`, so a spec here would assert the fiction
  rather than a behaviour.
- Local changes live in a `localStorage` overlay, keyed by identifier, merged over the seed by
  `mergeDataset`. Upserts are keyed so re-hydrating a seed never discards work in progress.
- `id` is stable and survives a rename. `slug` is the url and may change, so never key anything
  persistent on it. Categories are the exception: they are keyed by slug.
- `localStorage` keys are namespaced `pericles:`. Currently `pericles:overlay`, `pericles:theme`,
  `pericles:locale`, `pericles:mode`, `pericles:sound`, `pericles:sound-theme`, `pericles:remote` and `pericles:previous`.
  `pericles:mode` holds `"lecture"` on a device set to read only and is absent otherwise; `pericles:sound` holds
  `"on"` on a device that plays the interface sounds and is absent otherwise; `pericles:sound-theme` holds the
  material they play in, absent while it is the default one; `pericles:remote` is absent until a remote
  service is configured; `pericles:previous` holds the overlay the last import, restore, demonstration or reset
  of the content set aside, with when it was replaced, written by `WikiStore` only when it fits the quota and
  read back through `normalizeOverlay`.
- Images are a base64 data url or an absolute URL, nothing else: no path under `/media/`, and no
  image ships with the repository. A file chosen by the reader, for an illustration, a figure of the
  body or the logo, and base64 pasted where an address is expected, go through `ImageImportDialog` (`src/lib/components/editor/`), which reduces
  it to `IMAGE_MAX_SIDE` and encodes it as WebP at the quality the reader picks among
  `IMAGE_QUALITIES` (`src/lib/config/images.ts`). The reduction is not optional: the overlay
  shares the roughly five megabyte `localStorage` quota with all the text, which is why the dialog
  shows the weight of the image beside what the wiki already takes. `isImageSource` in
  `src/lib/utilities/url.ts` accepts a base64 raster (PNG, JPEG, WebP, GIF, AVIF, never SVG) in an
  image source only, for the dataset and for the sanitizer alike; a link never follows one.
- Dates: `createdAt`, `updatedAt` and `publishedAt` are real ISO timestamps. In universe dates live
  in `Entry.dates`, a list of `{ id, label, value }` rows: a page is dated by its own references, a
  birth and a death, a founding, an occurrence, and each row stands on its own point of the
  chronology under its intitulé. The value may be free text, which is why every date helper falls
  back to returning its input untouched. A page written before that field existed carries a single
  `timelineDate`, adopted by `normalizeDates` on the first read of the overlay and never written
  again.
- Every listing (`/entries`, `/categories`, `/timeline`, the home page) must handle having zero entries
  gracefully: a fresh browser starts from an empty wiki, so this is the default state, not an edge
  case. Show an inviting message with a link to create content, never a silent empty grid.

## Article Markdown

- Page bodies are Markdown, stored in `Entry.body`. Milkdown authors that Markdown, `marked` renders
  it. Milkdown is never used to display an article.
- Internal links use plain Markdown pointing at an internal path: `[Athéna Vance](/entries/athena-vance)`.
  There is deliberately **no** `[[wiki]]` syntax: standard links round trip through the editor
  untouched and still give us the link graph, the backlinks and the red links.
- Infobox values are one line of Markdown each, rendered by `renderPhrase`, so a row such as «Parents»
  links pages the same way. The link graph reads them with the body, and `retargetLinks` rewrites them
  with it.
- A link to a slug with no page becomes a red link, and its target renders a page inviting creation.
  This is a feature, not a broken state, and it must never throw or 404.
- Bodies start their headings at level 2. Level 1 is the page title, rendered outside the body.
- Do not author raw HTML in a body. `sanitizeHtml` strips scripts, dangerous tags, event handlers
  and executable urls, but it is regex based defence in depth for a single author site, not a
  hardened sanitizer. Do not extend its responsibilities, and do not present it as a security
  boundary.
- Components never call `marked` directly. Rendering goes through `renderArticle` or `renderInline`
  in `src/lib/utilities/markdown.ts`, so headings, anchors and link decoration stay consistent
  everywhere.

## Svelte 5 conventions

- Runes only: `$state`, `$derived`, `$derived.by`, `$effect`, `$props`, `$bindable`. No `export let`,
  no `$:`, no `writable` store, no `$store` autosubscription.
- Read the page with `import { page } from '$app/state'`, not `$app/stores`.
- Shared state lives in `src/lib/state/*.svelte.ts` as a class holding `$state` fields, exported as a
  singleton. `src/lib/state/wiki.svelte.ts` is the model to follow.
- An effect that only writes derived looking values is a smell. Reach for `$derived` first.
- Browser only code is guarded with `browser` from `$app/env`. Never touch `localStorage`,
  `document` or `window` during rendering, only from `$effect` or `onMount`.

## Static build constraints

- Every page is prerendered by crawling links from `/`. A page that no rendered `<a href>` points at
  will not exist as static HTML. This is why `/entries` lists every page, drafts included: it is the
  crawler's entry point into the corpus. With an empty seed, that listing is empty at build time, so
  `/entries/[slug]` and `/categories/[slug]` are never prerendered: every page of actual content is
  served through the SPA fallback instead. This is expected, not a regression to fix. Both `[slug]`
  routes say so with `export const prerender = "auto"` in their `+page.ts`, which keeps them out of
  `prerender_unseen_routes`; the build fails on any other route marked prerenderable and never reached.
- Editor routes cannot be prerendered. They export `prerender = false` and `ssr = false`, and the
  SPA fallback `404.html` serves them, along with every page that only exists in the local overlay,
  which today means essentially all content.
- That fallback is named `404.html`, not `200.html`. A static host cannot be told about a fallback;
  it can only be handed the document it already serves for a path it does not know, and GitLab Pages
  reads that name from the root of the project. A `200.html` nothing looks for is a fallback nothing
  ever serves, which is how the deployed site answered every `/wiki/<slug>` with the host's own error
  page while every listing worked. The status stays 404, which a browser renders like any other page.
- `+layout.ts` asks for `trailingSlash = "always"`, so every route is written as a directory holding
  an `index.html`. Without it, `/categories` is both a page and the parent of `/categories/manage`,
  the build writes `categories.html` beside a `categories/` directory, and the host has to guess which
  one the path means: GitLab Pages picks the directory, redirects to `/categories/`, finds no index
  and answers 404 for a page that prerendered perfectly well. `/entries` collides the same way the day a
  backend feeds the seed. The cost is that every url carries a trailing slash, which the client router
  appends on its own, so links written without one still work and specs assert `\/entries\/$`.
  `Path` values, such as the ones in `src/lib/config/navigation.ts`, must carry it explicitly.
- `app.html` declares no title and no description, in any of their forms. Its head is injected
  **before** `%sveltekit.head%`, so a value written there sits ahead of the one the page renders and
  wins, leaving two of each tag in the document. `PageMeta` in `src/lib/components/layout/` is the
  single source for the title, the description and their `og:`/`twitter:` counterparts, and every
  route renders it instead of a `<svelte:head>` of its own. What stays in the shell is only what no
  page can know: the repository url, the shared image, the author, the keywords, the theme colour.
- Server rendered output must never contain overlay data. The overlay is loaded in an effect, after
  hydration, so that the static HTML matches the (empty) seed exactly.
- There is **no service worker**, so nothing of the build is stored for a visit without a connection:
  the content lives in `localStorage` and needs none, but the application around it is fetched from
  the host like any other static site. Do not reintroduce one under the guise of a caching tweak.

## Semantic HTML

Use the element that carries the meaning: `<main>`, `<article>`, `<aside>`, `<nav>` with an
`aria-label`, `<header>`, `<footer>`, `<section>`, `<figure>` with `<figcaption>`, `<dl>` for label
and value pairs, `<button>` for actions and `<a>` for navigation. A `<div>` is for layout only.
Every interactive control without visible text needs an `aria-label`.

## Component decomposition

Components live in `src/lib/components/`, one responsibility each, PascalCase filename. Split a file
when a section gains its own logic or when it grows past roughly two hundred lines. Presentation
details that appear in more than one component, such as the colour of a category or the icon of a
page type, belong in `src/lib/config/`, not duplicated in markup.

A component belongs to the **domain** it serves, in a folder named after it: `dashboard/`, `data/`,
`editor/`, `layout/`, `live/`, `settings/`, `wiki/`. The root holds exactly three files, and it is
meant to stay that short: `ConfirmDialog`, `EmptyState` and `PageHeader`, the only controls reached
from nearly every section of the site. A fourth candidate is a signal to look again, since serving
two domains is usually serving one of them plus a listing that happens to reuse it. A component
imports its neighbours relatively, `./LiveItem.svelte`, and anything from another folder through the
`#lib` subpath import, `#lib/components/editor/EntryPicker.svelte`, always with its extension.

## Flowbite

Buttons, fields, radios, badges, alerts, toasts, keycaps, breadcrumbs, the tools dropdown, the mobile
drawer and the three dialogs come from `flowbite-svelte`. Reach for it before writing a control by
hand, and import by subpath, `flowbite-svelte/Button.svelte`, never from the package root: the root
is a barrel over every component in the library.

Every single choice on this site reads as a row of pills, so its radios are Flowbite's with the
appearance passed as `classes.label` and `RADIO_OVERLAY` from `src/lib/config/forms.ts` passed as
`class`. That constant, rather than the library's own `custom` variant, because `custom` hides the
input with `sr-only`, and a clipped element takes no pointer event: the pill would answer a click
only through its label, and `getByRole( "radio" ).check()` would stop reaching it.

Two controls stayed hand written on purpose. `CloseButton` was tried for the three dismissing crosses
and dropped: it carries `focus:outline-hidden`, so the focus ring has to be rebuilt, `m-0.5 p-1.5`
has to be undone, and it fires the dismiss context of whatever container it sits in, which for the
toast of `ConnectionStatus` and the drawer of `SiteHeader` is a second, invisible path to the same
state. `Tags` was tried for `ChipsInput` and dropped: it pulls `@floating-ui/dom`, its placeholder and
helper text are English, and its chips are smaller than a finger.

Four things it does not do on its own, and every one of them has bitten this codebase:

- **Its accessible names are in English.** «Close», «Breadcrumb», «Choose option ...». Anything it
  renders with a built in label needs a French one passed explicitly, and where the component gives
  no way to pass one, as with the close button of a `Modal`, use `dismissable={false}` and render
  your own control.
- **Tailwind does not see it.** `app.css` lists the folders of `dist` that are scanned. Adding a
  component means adding its folder, or it renders unstyled.
- **Half of it is a stylesheet, not a component.** A checkbox and a radio are drawn by
  the operating system, and `text-primary-600` on one of them colours nothing. `@plugin
  'flowbite/plugin'` in `app.css` is what strips them to `appearance: none` and repaints the tick and the
  dot, so the classes `Checkbox` and `Radio` carry have a surface to
  land on. Only its `forms` group is enabled; the four others are for widgets this site does not have.
- **`size="sm"` does not mean one height.** Flowbite gives an `Input` `py-1` and a `Select` `py-2.5`,
  so the two on the same row stand twelve pixels apart. `SMALL_FIELD` in `src/lib/config/forms.ts`
  brings the input up to the menu; pass it to every small input.
- **A `<dialog>` does not inherit the text colour.** The user agent gives one `color: CanvasText`,
  which resets the light cream coming down from the body to plain black, and in the dark theme that is
  black on near black. `Modal` and `Drawer` therefore spell out `text-ink-800 dark:text-paper-200`
  themselves, and anything placed inside one that relies on inheritance has to be checked in the dark
  theme, which the Playwright suite only visits for the search palette.
- **`primary-*`, `gray-*` and `red-*` are aliases of the editorial palette**, declared in `@theme`. Nothing in
  `src/` writes those three scales by hand; they exist so the classes compiled into the library resolve
  to our colours.
- **Its dialogs must not carry a Svelte transition.** `Modal` and `Drawer` are real `<dialog>`
  elements opened with `showModal`, and a transition keeps one mounted for the length of its outro. A
  dialog closed while its intro was still running never finishes leaving: it stays on screen, modal,
  with the page behind it inert. Pass `transitionParams={{ duration: 0 }}` and let the CSS in
  `app.css` do the entrance.

The dashboard charts are **not** Flowbite's, and no charting library is installed. `BarChart.svelte`
and `ActivityChart.svelte` lay their bars out with the grid and a couple of keyframes, which for two
graphs is both smaller and better behaved: they prerender, they follow the theme through the same
`dark:` variants as everything else, `prefers-reduced-motion` reaches them from `app.css`, and their
labels and figures are real text rather than an SVG that has to be described twice. ApexCharts was
tried and removed: it weighed four hundred and sixty seven kilobytes, more than the rest of the
application put together, and needed all four of those things wired by hand.

## Planning before implementation

For any change spanning several files, agree on a plan before writing code. Trivial fixes, a typo,
a single line, a copy change, go straight to the edit.

## End-to-end tests (Playwright)

Tests live in `tests/e2e/` (config: `playwright.config.ts`) and exercise the whole app end to end.
Never start a preview or dev server for them by hand: Playwright's own `webServer` builds the site
and serves it.

**Running `npm run test` needs no permission**, on any change and as often as it takes. Playwright
runs headless unless told otherwise and `playwright.config.ts` never tells it otherwise, so a run
opens no window and steals no focus. Keep it that way: never pass `--headed`, `--ui` or `--debug`,
which would put a browser in front of whatever the user is doing. Everything a failure leaves behind
is on disk, the report in `playwright-report/` and the traces and screenshots in `test-results/`.

**Whenever a change touches user facing behaviour, update the matching spec or specs in the same
commit**:

- `tests/e2e/home.spec.ts` — home page (hero figures, featured pages, live excerpt, category counts,
  empty wiki).
- `tests/e2e/entries.spec.ts` — encyclopedia index (keyword, nature, category and status filters,
  sorting, empty states).
- `tests/e2e/article.spec.ts` — a single page (infobox, table of contents, backlinks, related reads,
  red links and the page written from one).
- `tests/e2e/editor.spec.ts` — creation, edition, deletion, slug derivation and collisions, the
  templates, the Milkdown body, the link picker, the name generator, the unsaved changes guard, saving in place,
  the rewrite of incoming links on a rename, the categories, the suggested vocabularies.
- `tests/e2e/categories.spec.ts` — overview, one category, and management (create, rename, delete).
- `tests/e2e/live.spec.ts` — feed (pinned group, day groups, severity and tag filters, composer,
  edition, deletion, the site wide alert banner).
- `tests/e2e/timeline.spec.ts` — chronology (grouping by year, every shape of in universe date).
- `tests/e2e/dashboard.spec.ts` — figures, breakdowns, the activity chart, most cited pages, red
  links, points of attention.
- `tests/e2e/data.spec.ts` — inventory of the browser, export to `wiki.json`, import, reset.
- `tests/e2e/settings.spec.ts` — identity of the wiki, the pages put forward on the home page, the save
  bar, and the language switch with its guard on unsaved changes. These reach `/settings` by clicking,
  never by `goto`: the form snapshots the identity when it initialises, which on a cold load happens
  before the overlay has been read. The demonstration content of `/data` is deliberately not covered,
  see the data rules.
- `tests/e2e/navigation.spec.ts` — header, tools menu, search palette, theme, on both viewports.
- `tests/e2e/remote-backup.spec.ts` — the optional snapshot service and S3 bucket, the contract shown beside
  each, entirely mocked.
- `tests/e2e/accessibility.spec.ts` — axe over every page, both viewports. It asks for reduced motion
  before measuring, since axe samples the colour an element happens to have and would otherwise read
  a listing halfway through its entrance and call every card a contrast failure.

**Add tests sparingly.** Every test is paid twice, once per project, and each one boots a browser
context, writes the overlay and loads a page before it asserts anything. Before writing a new
`test(...)`, look for the one that already reaches the same page in the same state and extend it
with the new assertions or the next step of the journey: a filter that clears belongs in the test
that filters, a guard that refuses and then lets go is one journey, not two. A new test is
justified only when it needs a starting point no existing test has (another dataset, an empty
wiki, a mocked service answering differently) or when folding it in would make a failure
ambiguous. Never assert in a second spec what a first one already proves: a draft marker checked
after an edit needs no test of its own on the article page.

Conventions to follow:

- Reach a starting point through the `wiki` fixture of `tests/e2e/utilities/fixtures.ts`
  (`open`, `openEmpty`, `openWith`, `navigate`, `confirm`, `storedOverlay`, `storedEntry`) rather
  than duplicating navigation or storage logic.
- **Answer a confirmation through `confirm`, and close the drawer through `navigate` or
  `waitForDrawer`.** Both wait for the dialog to have left the page, and that wait is not optional: a
  modal `<dialog>` holds the page inert until it is gone, so a click or a fill aimed at what is
  behind it lands on nothing, silently, and the spec carries on against a page that never received
  it. This is the failure that looks like a mystery, so reach for the helpers rather than for a
  locator.
- Nothing in `src/` knows the suite exists, and it must stay that way: no seed file, no test mode, no
  build flag. `open`, `openEmpty` and `openWith` write the `pericles:overlay` key before the first
  paint, in the shape `WikiStore` writes it, so a spec exercises the real loading path. Serving a
  fixture to the app instead would only reintroduce the branch in `+layout.ts` this replaced.
- Assert on the French strings the components actually render, and reach for accessible queries
  (`getByRole`, `getByLabel`, `getByText`) over CSS selectors. Never assert on a relative date: those
  move on their own. `open`, `openEmpty` and `openWith` pin `pericles:locale` to `"fr"` before first
  paint, since the base locale the application falls back to is English: without that pin, every one
  of these assertions would fail rather than the one spec that actually exercises the other language.
- Never hardcode content the fixture already describes. Read it through the constants of
  `tests/e2e/utilities/dataset.ts` (`PAGES`, `CATEGORIES`, `LIVE`, `COUNTS`) so the suite follows the
  fixture rather than drifting from it.
- A change that reaches `localStorage` gets checked there too, through `storedOverlay` or
  `storedEntry`: a page that looks saved but never got persisted is the failure that matters.
- Mock every external call with `page.route()`, as `remote-backup.spec.ts` does for the snapshot
  service. No spec ever reaches a real host.
- Both projects run every spec, `chromium` on a desktop viewport and `Mobile Chrome` on a phone one.
  The header hides its navigation below the `lg` breakpoint, so branch on `isNarrow( page )` rather
  than assuming a desktop.
- `tests/e2e/utilities/host.js` serves `build/` with the `404.html` fallback, since `vite preview`
  answers 404 for every page that only exists in a browser's storage. Keep the suite on it. It serves
  that fallback **under a 404 status**, as a real host does: answering 200 made the suite kinder than
  production and hid the whole class of failure where the site is reached by url rather than by a
  click. A spec that reaches a page of content directly is therefore reading a 404 response, which is
  the real thing rather than a quirk to work around.
- Adding a view, a mutation of the store or a shortcut without extending a spec leaves the work
  incomplete. Extending a spec means extending a test of it first, and adding one only as above.

## Preview and dev server

**Never start a dev server on your own initiative.** The user runs it. Verification is done through
`npm run check`, `npm run build` and `npm run test`, none of which needs asking. If a running preview
is genuinely needed to prove a behaviour, ask first: a dev server holds the terminal and paints a
window, which is exactly what the headless suite is there to avoid.

## Commits

Conventional Commits, lowercase description:

```
feat(wiki): add backlinks panel to article pages
fix(markdown): keep heading anchors stable across emphasis
docs(readme): update architecture diagram
```

End every commit message with the model attribution line:

```
Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>
```

Do not commit or push unless asked.

## Architecture diagram

`README.md` holds a Mermaid diagram of the data flow, from the `localStorage` overlay to the rendered
pages and back out through the export. Update it in the same commit as any change to that flow.

## Structure

```
docs/
    PRODUCT.md                  audiences, purpose, principles, brand commitments
    DESIGN.md                   the visual system as shipped
locales/
    .inlang/                    inlang project settings, message-format and m-function-matcher plugins
    en.json                     message catalogue, base locale
    fr.json                     message catalogue, French
src/
    app.css                     theme, dark mode variant, shared component classes
    app.html                    shell, pre paint theme script, manifest and theme colour
    hooks.server.ts             Paraglide request middleware, %paraglide.lang%/%paraglide.dir%
    hooks.ts                    de-localizes the URL before SvelteKit's own routing sees it
    lib/
        components/             the three controls every section shares, then one folder per domain
            dashboard/          figures and charts
            data/               file backup, remote backup, local content, demonstration content, the two resets
            editor/             page form, heading, infobox card, settings, writing help, templates, Milkdown editor, pickers, name generator, image import
            layout/             header, tools menu, tools tabs, search palette, theme, connection status, undo toast, page meta
            live/               live feed, composer, alert banner
            settings/           identity of the wiki, featured pages, preferences of this device
            wiki/               article body, infobox, table of contents, backlinks, cards, filters
        config/                 templates, generator, palette, severities, navigation, motion, forms, remote failures, images, storage, sounds
        demo.ts                 the demonstration wiki, imported on demand from /data
        demo-illustrations.ts   its seven plates, WebP in base64, imported by demo.ts alone
        locales/                generated by the Paraglide vite plugin, gitignored, never hand edited
        state/wiki.svelte.ts    seed plus overlay, link graph, mutations, export and import
        state/remote.svelte.ts  connection to the optional snapshot server or S3 bucket
        state/sync.svelte.ts    wiring between the two: send, restore, the check made on arrival
        state/reading.svelte.ts whether this device only reads, which hides the authoring controls
        state/sound.svelte.ts   whether this device plays the interface sounds, and the cue of an outcome
        types.ts                every data contract
        utilities/              markdown, dataset, remote, s3 (SigV4 signing), search, stats, date, slug, url, plural, image, image-block, size, download
    routes/
        +layout.ts              installs an always empty seed, sets prerender
        +layout.svelte          installs the dataset, frames the site
        entries/                index and article pages
        categories/             overview, per category pages, management
        live/                   live feed
        timeline/               dated pages, by year
        dashboard/              dashboard
        new/, edit/             editor, outside prerendering
        data/                   export, import, remote backup, demonstration content
        settings/               identity of the wiki, featured pages, language
static/
    assets/favicon.svg          icon of the site and of the installed application
    assets/fonts/               self hosted Public Sans, Source Serif 4 and IBM Plex Mono, latin subset
    manifest.webmanifest        name, icons and shortcuts of the installed site
tests/
    e2e/                        one spec per section of the site
        utilities/dataset.ts    the fixture wiki, and the constants specs assert against
        utilities/fixtures.ts   the `wiki` fixture: seeding, navigation, stored overlay, pinned locale
        utilities/host.js       static host for `build/`, with the `404.html` fallback
```
