# OpenRive design rules

Read this before you create or change any screen. It applies to `apps/web` and `packages/ui`.
`bun run test:design` fails when a class steps outside these scales.

## The system: Fluent 2

OpenRive is a dense desktop productivity tool: panels, small controls, a pointer and a keyboard, on macOS, Windows,
Linux and the web. [Fluent 2](https://fluent2.microsoft.design/layout) is made for that kind of product: a 4px base,
compact controls and a type scale that starts small. It is the only system we take sizes from. Mixing scales from
several systems is what made screens look uneven.

A few rules Fluent does not cover come from elsewhere, and none of them adds a size:

- One main action per view, and window controls that belong to the system (Apple HIG).
- Space, not lines, groups things. More space around something makes it more important (Carbon, Material 3).
- Space inside a group is smaller than space between groups (Ant Design).

## Spacing

The root font stays at 16px, so a Tailwind step is 4px. **Never set a font size on `html`**: it shrinks every token.

| Step | px | Use |
| --- | --- | --- |
| `0.5` | 2 | inside segmented controls and tags |
| `1` | 4 | between icon buttons |
| `1.5` | 6 | icon and its text in tight rows |
| `2` | 8 | between controls, rows of a form, inside small buttons |
| `3` | 12 | padding of panel sections and cards |
| `4` | 16 | between cards, padding of dialogs and page cards |
| `6` | 24 | page margin, between page sections |
| `8`, `10`, `16` | 32, 40, 64 | large empty areas |

Not in the scale: `2.5`, `3.5`, `5` and values in brackets such as `p-[7px]`.

## Text

| Class | Size / line | Use |
| --- | --- | --- |
| `text-2xs` | 10 / 14 | tags, ruler and timeline ticks |
| `text-xs` | 12 / 16 | the default: controls, panels, descriptions |
| `text-sm` | 14 / 20 | names of cards and sections |
| `text-base` | 16 / 22 | dialog titles |
| `text-xl` | 20 / 26 | page title, one per page |
| `text-2xl` | 24 / 32 | large numbers |

Weights: 400, 500 for controls and names, 600 for titles. Sentence case. Left-aligned; numbers in tables right-aligned.

## Sizes

| Height | Use |
| --- | --- |
| 24 (`h-6`, `.field`, `.btn-sm`, `.icon-btn`) | controls inside panels, timeline tracks |
| 28 (`h-7`) | list rows, segments inside a 32px control |
| 32 (`h-8`, `.btn`, `.icon-btn-lg`) | toolbars, pages and dialogs; the first row of every editor panel |
| 40 (`h-10`) | sign-in forms |
| 44 (`h-11`) | the top bar, on every screen |

Icons are 12, 16 or 20px. 16 is the default; 12 is for marks next to text; 24 is for empty states.
Controls on the same line have the same height.

## Corners

`rounded-sm` 2px for tags, `rounded-md` 4px for controls, `rounded-lg` 8px for cards and menus, `rounded-xl` 12px for
dialogs, `rounded-full` for avatars and pills. Nothing else exists.

## Color

Use the names, never a hex value in a class. Canvas drawing code and user content are the exception.

- Surfaces: `bg0` page, `bg1` panels and cards, `bg2` menus and groups, `bg3` controls, `bg4` hover, `stage` artwork
  and code, `well` the track of a segmented control. `line` is darker than the panels: it reads as a gap between them.
- Text: `t0` main, `t1` controls, `t2` descriptions, `t3` hints. All of them reach 4.5:1 on `bg0` to `bg3`.
- `editor-accent-strong` behind white text; `editor-accent` for lines, icons and focus, never behind white text.
- `key` marks keyframes and keyed values, `anim` values moved by the current animation. Nothing else is yellow or pink.
- States: `danger-soft` with `danger-text`, `warn-soft` with `warn-text`, `selected` for the chosen row.

## Layout

- Pages: `AppHeader`, then content with `px-6 py-6`. File lists are at most `max-w-350` wide, settings `max-w-250`.
- Page title on the left, actions on the right, both on one line.
- One `btn-primary` per view. A repeated card action is a plain `btn`.
- Inspector rows use `Row`: a 64px label, then the controls. Its fields have no box until hover or focus.
- An empty inspector section is only its title and a **+**. The explanation goes in the button's `title`.
- One choice out of a few uses `segments`, with `aria-pressed` on the chosen button.
- Text inside a toolbar never wraps. When there is no room the bar scrolls, or whole controls move to a second line.

| Width | What changes |
| --- | --- |
| under 480 | secondary links and the account name are hidden |
| under 640 | one column, 8px page bar padding |
| under 1024 | toolbar buttons show only icons |
| 1024 and up | full layout; the editor folds its panels by its own available width |

### The editor

| Place | Holds |
| --- | --- |
| Top bar | menu, tools and code on the left; the file name; Preview and Export; Design / Animate, as wide as the inspector |
| Left column | `PanelSection`s that fold and share the height: Hierarchy, Theme, Assets, Animations |
| Center | the Stage with its zoom, the code beside it (below it when narrow), the timeline or state machine under both |
| Right column | the selected object; the selected keyframes stay pinned at the bottom |

- Every panel starts with a 32px row (`editor-panel-header` or `editor-strip`), so the rows line up across columns.
- Related tools share one button with an arrow that opens the others.
- The strip above the canvas is blue only while a state machine plays.

## Accessibility

- Every icon-only button has a `title` or `aria-label`.
- Focus stays visible. Do not remove the outline without a replacement.
- Color is never the only sign of a state.
