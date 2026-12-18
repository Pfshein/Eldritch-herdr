# Eldrich Herdr

An animated map of Innsmouth sits above the active terminal. Cthulhu watches the sea while the agents in the selected space gather at five stone platforms. Their positions show who is busy, waiting, done or in trouble. The preview uses a sample roster.

![Eldrich Herdr](preview.png)

## What you see

- A dark teal window with bronze borders, pale lettering and jade highlights. The left register starts at 246 px wide. A tentacled eye sits above the Spaces and Agents lists. Titles use Georgia with the system fallback. Terminals retain the user's font.
- Spaces show a closed bronze eye except for the open jade eye of the active space. The Agents list spans all spaces. Each row shows a hooded portrait, the agent name, its space and a colored status. The focused agent has a jade background. A scroll bar keeps long lists accessible.
- A 46 px tab strip spans the work area. The active tab has a copper outline and heavier lower edge. Files and Changes can open on the right, initially at 368 px.
- The Watch and terminal start with a 3 to 2 split. The terminal has stone and bronze rails, a 36 px pane header, a portrait, a path and split, zoom and close buttons. The map can shrink to 96 px tall.

## How it behaves

- Idle agents breathe at the blue camp. Working agents raise green light at the altar. Blocked agents in orange signal from the cage. Done agents display scrolls at the pier. Agents reporting errors kneel under red runes at the fire.
- Agents teleport on state changes. Keep each slot stable while its occupant stays in the same state. Preserve the underlying terminal error even if the agent summary says blocked. Include live descendants without their own panes.
- Hover over a cultist for name, state and location. Click the sprite or its register entry to focus the agent or peek at a helper. The cage bars never block clicks.
- Keep the map scoped to the selected space. A single click in Agents focuses a pane in any space or opens a preview for a helper without a pane. List pinned agents first, then use Herdr's shared priority or space order. Match keyboard navigation to the listed panes.
- The register plus creates a space. Switching spaces opens the selected eye in 160 ms, closes the old one in 110 ms and resets the map page. Folding the sidebar keeps the eyes, portraits and status dots. The optional Hide mode leaves a restore button on the tab strip.
- Click a tab to select, double-click to rename, drag to reorder, right-click for the tab menu and scroll the wheel to cycle tabs. Panel choices follow the space. Use the existing layout picker to switch back. No custom key bindings are required.
- The six-second breath repeats at 30 fps. The eyes glow red after a minute, then every two minutes. At 300 px tall or less the map shows Cthulhu and the vortex. All agents remain in the register.
- **Cthulhu’s New Year hat** in Settings → Look applies to both map sizes. Auto shows it from December 15 through January 14 on the local calendar. Always and Off override the dates. Draw the six-second `environment/overlays/new-year-hat.webp` loop on the full creature frame, outside the two eye crops.

## Built from

Copy only `layouts/eldritch-shore.json`, `mods/eldritch-shore/` and `mods/eldritch-shore-tabs/` to matching paths under the Herdr Desktop app home. Keep existing settings and other layouts. No install script, theme file, custom font or build step is required.

The root row contains a sidebar and work column. Use the built-in `sheet-side` for top and foot. The `eldritch-shore` mod draws the register, watch, pane and rail roles. The work column contains the custom tabs, Watch and a work-body row with the hidden left margin, native active tab and optional Files/Changes stack. Keep the node IDs `sidebar`, `sheet-left-margin`, `panel`, `panel-body`, `files`, `changes` and `main`.

Use the built-in graphite base with the layout's color overrides including #051a20 for the sea, #e4deca for text, #85d7a7 for active indicators and the 16 ANSI colors. Keep the native terminal opaque. The tab strip uses the installed Herdr icons, menu and new-menu overlays. It maintains per-space panel choices in mod-local storage and remembers sidebar width via the layout's shared key.

Read `agents()`, `terminals()`, `spaces()`, `focused()` and `panes()`. Use `setAgentOrder()` for navigation and `run` for native space, tab, pane, window and layout commands, including `pane.focus` and `terminal.peek`. Use `layout()`, `layoutOptions()`, `settings()`, `window()`, `theme()`, `props()`, `shared()`, `setShared()` and `openOverlay()` for the shell. Neither custom mod launches programs, reads arbitrary user files or contacts remote services.

Keep the placement logic in `model.js`, the 1536 × 870 coordinate grid, zones and projections in `world.js`, timed eye color and clip rectangles in `tide.js`, UI in `order.js` and the scene in `main.js`. Render the ocean first, then islands, bridges, Cthulhu, the inscription, agents sorted by foot height, cage bars and hit targets. Extend central bridges at wider aspect ratios. Reuse the bundled PNG, SVG and animated WebP files.

## Watch out

- Keep both complete loops in `mods/eldritch-shore/assets/environment/layers/`. The upper image stacks two eye colors and the lower one is shared. Keep their player IDs stable and change only the crop. Preserve two rows of overlap on each side of the join. Keep each asset below 16 MiB.
- Each page supports 20 agents in the cage and 10 at each other station. Add page arrows for overflow. Do not lose helpers or duplicate agents from another space.
- Keep the 44 px minimum sidebar width and the 76 px macOS fold width. A width below 160 px selects the compact register. In Hide mode show the left margin while hidden and restore it together with the sidebar.
- Use matching versions of both mods. If a folder name conflicts, update all references including image paths when resolving the collision. Keep the tab strip's Apache-2.0 license and notice.

## Done when

1. Run `herdr-app check` on each installed mod directory and switch with `herdr-app do layout.switch --name eldritch-shore`.
2. Verify Cthulhu and the water animate on a fresh install with no development tools. Resize across the compact threshold and verify the full map returns.
3. Switch spaces, fold and restore the sidebar, then try Hide and restore from the tab bar. Select an agent and a helper. Verify both actions and their status indicators.
4. Check a roster with 11 working agents and page to the last one. Check a failed agent appears at the fire. Switch back to the original layout without changing keys or settings files.
5. In two spaces, run agents with matching names. Verify both rows show their own space. Select the background agent in one click and verify the map follows it. Repeat with the sidebar folded.
6. Switch the hat between Always and Off in full and compact views. Verify that only the hat changes, then restore Auto.
