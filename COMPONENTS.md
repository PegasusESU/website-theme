# Components: what to use when

Choose from here before designing something new. Everything listed is in the theme: `/assets/theme/styles.css` for
classes, `/assets/theme/ui.js` and `/assets/theme/patterns.js` for functions. To see it all in light and dark, run
`npm run preview` in `website-theme` (http://localhost:8788).

## Decide the page first

| Question | Answer |
| --- | --- |
| Mostly forms filled in on a phone? | `"layout": "mobile"` in `theme.json` (608px) |
| Dashboards, tables or an editor? | `"layout": "desktop"` (1120px, the default) |
| Last word of the big heading purple? | `"focus": "on"` (default). A one-word heading stays the heading colour |
| Does the heading need context above it? | An `.eyebrow`, only if it adds something. Leave it out otherwise |

Every page, in this order: app bar (`.appbar`), then `.workspace` holding a `.page-head` (`.eyebrow` if any, `h1`,
`.lede`, and the page's main button beside it), then `.panel` blocks, then the footer (`.pegasus-foot`). Keep the app
bar, footer and appearance switch. In a page built by script, use `pageHead()`.

## Moving around

| I need to… | Use | Notes |
| --- | --- | --- |
| Move between the tool's main areas | `.appnav` links, `aria-current="page"` on the current one | Three or more get their own row on a phone |
| Six or more main areas | Group related links under a button: `.appnav-group` holding `button.appnav-trigger` and `.appnav-menu` (hidden) of links | The button is highlighted while a link inside is current; the group hides itself if all its links are hidden. Keep the first few areas as plain links |
| Switch what the whole tool shows (which group) | `.appbar-select` | |
| Show whether work is saved | `.sync`, with `.waiting` or `.problem` | In `.appbar-actions` |
| Sign in, reach account settings or the admin pages | `.appbar-account` filled by `/assets/theme/account.js`, last in `.appbar-actions` | Silhouette signed out, initials signed in. Every tool with sign-in: [SIGNIN.md](SIGNIN.md) |
| Switch between a few views of one page | `.tabs` | Style only: the page handles `aria-selected` |
| Lay out a settings-like page with several parts | `sideNav()` in `.side-layout > .side-nav`, content in `.side-main` with a `.side-title` | Pills on a phone |
| Tuck away detail most people skip | `details.more` | Not for menus of actions |

## Actions

| I need to… | Use | Notes |
| --- | --- | --- |
| The one main action of a view | `button.btn.btn-solid` | One per view |
| Other actions | `.btn` | Add `.small` in rows and cards |
| A minor action that shouldn't draw the eye | `.btn.btn-quiet` | |
| Delete or remove | `.btn.btn-danger`, and ask with `confirmDialog()` using `{ danger: true }` | Name the action on the button, not "OK" |
| A button on the app bar | `.btn.btn-ghost` | Only there |
| Four or more actions, or rare ones | `menu()`, destructive item last with `danger: true` | Never build a menu from `<details>`: it fails on iPhone |
| An icon with no words | `.icon-btn` with an `aria-label` | Prefer words, with `icon()` beside them |
| Save or publish a page of changes | `saveBar()` | Don't also put a save button at the foot of the form |

## Asking for information

| I need to… | Use | Notes |
| --- | --- | --- |
| Text, numbers, dates | `.field` with a `.field-label`, or `field()` with `input()` or `textarea()` | Two columns with `.fields`; `.wide` spans both |
| Pick one of two to six, worth reading, especially on a phone | `.options` of `.option` cards with radio buttons | Large to tap, tints when chosen |
| Pick several of a few | `.option` cards with tick boxes, or `chips()` when the names are short | |
| Pick one of many | `select()` or `<select>` in a `.field` | |
| One yes or no | `.check` | |
| Say what's wrong | `.field-hint` for help, `.field-error` for errors, `.field.missing` on the field | |
| A short task without leaving the page | `dialog()` | Becomes a bottom sheet on a phone |

## Showing information

| I need to… | Use | Notes |
| --- | --- | --- |
| A list of things you can open | `.cards` of `.card`: `.card-main` (`.card-title`, `.card-meta`) and `.card-side` | The default for records |
| Compare rows across columns | `table.data.stacking` in `.table-scroll`, `data-label` on each cell | Stacks on a phone |
| The details of one record | `dl.kv` | |
| Counts that need acting on | `.flags` of `.flag`; `button.flag` with `aria-pressed` when it filters a list | Colour only when it needs attention |
| Nothing to show | `.empty`, saying what to do next | |
| A status on a record | `.badge` | Colours below |
| Something to read about this page | `.notice` | Stays until the situation changes |
| Confirm something just happened | `toast(message, 'ok')` or `toast(message, 'error')` | Disappears by itself, so never for anything that must be read |
| Numbered stages | `.step` in the heading | |
| Waiting | `.spinner` | |
| Long text such as a privacy policy | `.legal-page` | |

## Colour means something

| Meaning | `.badge` | `.flag` | `.notice` |
| --- | --- | --- | --- |
| Neutral, draft | `.badge` | `.flag` | `.notice` (teal, for information) |
| Current choice, waiting on someone | `.badge.purple` | `.flag.purple` | |
| Done, approved | `.badge.good` | | `.notice.good` |
| Due soon, check this | `.badge.warn` | `.flag.warn` | `.notice.warn` |
| Overdue, wrong | `.badge.bad` | `.flag.bad` | `.notice.bad` |
| Information | `.badge.info` | `.flag.info` | `.notice` |

Say it in words too: colour is never the only signal. In a project's own styles use the colour roles, never hex
values, so dark mode keeps working: `--ground`, `--panel`, `--wash`, `--tint`, `--tint-ink`, `--text`, `--ink`,
`--muted`, `--line`, `--field-line`, `--accent`, `--on-accent`, `--danger`, and the pairs `--red-wash`/`--red-ink`,
`--amber-wash`/`--amber-ink`, `--green-wash`/`--green-ink`, `--teal-wash`/`--teal-ink`.

## Spacing

A **4px base**. Every padding, margin and gap is one of these steps (or 0, or a 1 to 3px hairline), as the tokens
`--space-1` 4, `--space-2` 8, `--space-3` 12, `--space-4` 16, `--space-5` 20, `--space-6` 24, `--space-8` 32,
`--space-10` 40, `--space-12` 48, `--space-16` 64, `--space-20` 80, `--space-24` 96 (the last two only for landing page bands). Use the token in a project's own styles; `test/spacing.test.mjs` fails
on any other pixel value in the theme.

| Where | Step |
| --- | --- |
| Icon to its text, label to its input | 4 |
| Between elements inside one component (button groups, badges, fields in a form, a card's lines) | 8, or 16 between form fields (`.fields` and `.panel` use 16) |
| Padding inside a card, list item or panel | 16 (panels use 20 to 24) |
| Objects in the same container, and sections on a phone | 16 to 24 |
| Between sections on a wide screen | 32 to 48 |

Closer things belong together: the smaller the gap, the more related the items look, so a label sits nearer its input
than the field above it. Name the step, not the pixels (`--space-4`, not `16px`), so a value can change in one place.
The steps are the multiples of 4 up to 32, then 40, 48 and 64. Keep to them: two near-equal values (20 and 24, say)
make a layout look uneven rather than different, so prefer 16 or 24 and use 20 only where a panel already does.

Laying out a form: use `<form class="panel">` (a column with a 16px gap), with `.field` for each input and `.fields`
for two side by side. Never invent a layout class; a `<form>` with bare fields has no gap at all. Start with more
space than you need and take it away, rather than the reverse.

## Landing pages

A tool's public front page (what people see before they sign in) is not an app page, so it does not use the app bar,
`.workspace` or `.panel`. It is `<body class="landing">`: a `.landing-bar` header, then full-width `.landing-band`
sections, then the footer (`.pegasus-foot`). Each band holds one `.landing-wrap` (up to 1240px wide), so the content
lines up and the band's background runs edge to edge. Bands alternate plain and `.wash`; the closing call to action
is `.landing-band.bar`.

| Part | Use |
| --- | --- |
| Header | `.landing-bar` inside a `.landing-wrap`: `.landing-brand` with a `.landing-mark` tile and the name (`<small>` for the tagline), `.landing-links` for in-page links, `.landing-actions` for the buttons. A button that looks like a link is `.landing-link`; the one main action is `.landing-cta` |
| Hero | `.landing-hero`: text on the left (`.eyebrow`, `.landing-title` with its last words in a `<span>`, `.landing-lede`, `.landing-buttons`, `.landing-note`), a `.landing-shot` on the right. One column on a phone |
| Buttons | `.landing-primary` (purple, 44px, the arrow goes in the label as `<span aria-hidden="true">→</span>`) and `.landing-secondary` (a text link in the accent colour). One primary per band |
| Section opening | `.landing-intro`: centred `.eyebrow`, `.landing-heading` (the h2), then a short paragraph |
| Feature cards | `.landing-cards` (4 across, 2, then 1) of `.landing-card`, each with a `.landing-icon` tile, an h3 and a paragraph |
| Walkthrough | `.landing-steps` of `.landing-step` (copy and picture side by side; add `.reverse` to swap them). The copy is `.landing-step-copy` with a `.landing-step-number`, an h3 and a paragraph |
| Pictures | `.landing-shot`: a `<figure>` with a rounded frame, border and soft shadow, an `<img>` with its width and height, and a `<figcaption>` |
| Questions | `.landing-faq`: one `<details>` per question, the `<summary>` is the question |

Spacing: bands are 80px top and bottom (48 on a phone, set by `--space-20`), the hero 48 above and 80 below, gaps
between cards 16, between walkthrough steps 80. Headings use the landing type: `.landing-title` is 44 to 68px and
`.landing-heading` 30 to 44px, both weight 800 with tight tracking. Tool-specific parts (a mode switch, a side panel)
go in the tool's own `app.css`, built from the same colour roles and spacing steps.

## Icons

Lucide only: `icon('plus')`, or `<svg class="icon" aria-hidden="true"><use href="/assets/theme/icons.svg#plus"/></svg>`.
Don't type symbols such as `+` or `✕` as icons. A missing one is added to `scripts/build-icons.mjs` and released.

## Rules

- Write "Pegasus ESU": on `1ststratton.org.uk` it shows as "1st Stratton", with that logo. Text in `.legal-page`, or marked
  `data-brand-keep`, stays as written.
- On a tool served on `1ststratton.org.uk`, put `data-brand-keep` on anything showing names from OSM or typed by
  people (sections, events, meetings, titles). A section called "Pegasus ESU" is not branding.
- No CDNs, inline scripts or `style=""` attributes: the Content-Security-Policy blocks them.
- A project's own styles go in `public/assets/app.css`. Never edit `public/assets/theme/`.
- Before writing a new component, check this list. If one project needs it, build it in that project with the colour
  roles. Once a second needs it, move it into the theme, list it here and release.
- Check every page on a phone and a desktop, in light and dark.

## Not in the theme yet

Candidates to add when a second tool needs them. `risks` builds its own versions of the first four.

- A back button with the record's title and actions, for editing screens.
- A row of pills to jump between the numbered parts of a long form.
- A formatted-text box.
- A scoring grid (likelihood against severity).
- A search-and-filter toolbar above a list.
- A script helper for `.tabs`.
