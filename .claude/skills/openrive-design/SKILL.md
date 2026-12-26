---
name: openrive-design
description: Design rules and visual check for OpenRive screens. Use whenever a page, panel, dialog, menu or any style in apps/web or packages/ui is created or changed.
---

# Design an OpenRive screen

1. Read `DESIGN.md` in full before you write any markup. It holds the only spacing, text, size, corner and color
   values allowed.
2. Reuse before you build: `packages/ui` (Modal, Tabs, ListRow, PanelHeader), and the classes `btn`, `btn-sm`,
   `icon-btn`, `icon-btn-lg`, `field`, `section`, `panel`, `panel-title`, `segments`, `editor-strip`, `editor-tab`, `label`, `menu`.
3. Decide the hierarchy: what the screen is for, its one main action, and what can be quieter.
4. Write it with the scales. If a value seems to be missing, use the nearest one. Change `DESIGN.md` and the tokens in
   `packages/ui/src/styles/globals.css` only when a whole kind of element needs it.
5. Run `bun run test:design`.
6. Look at the result. Start the app on a scratch project and take a screenshot at 1440, 900 and 375px wide, with the
   changed menus and dialogs open. Never judge a screen from its code.
7. Check each screenshot:
   - Alignment: edges line up, controls on one line have one height, labels and values start at the same place.
   - Space: groups are closer inside than between, nothing touches a border, nothing is cut off.
   - Hierarchy: the title and the main action are found first; there is one primary button.
   - Text: nothing wraps in a toolbar, long names end in an ellipsis, hints are readable.
   - Width: no sideways page scroll at 375px.
   - States: hover, focus, selected, disabled, empty, error and read-only.
8. Fix what you find and take the screenshots again until the list passes.
9. Report the widths and states you looked at, and what you could not check.
