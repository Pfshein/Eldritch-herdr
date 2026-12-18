# Eldrich Herdr

A Lovecraftian layout for Herdr Desktop. Cthulhu watches over your active space. Each agent has a place on the shore, so you can see who needs input, who finished and who hit an error. Click a cultist to jump to its terminal.

![Innsmouth Shore with 60 sample agents](preview.png)

| Agent | Where to look |
| --- | --- |
| Idle | Blue sashes at the camp |
| Working | Jade light at the altar |
| Blocked | Orange sashes behind the bars |
| Done | Scrolls on the pier |
| Error | Red halos around the fire |

## Install

Use Herdr Desktop with its built-in panels. No Node.js, compiler, extra fonts or build step is required.

**With an agent**, give it this folder and ask it to read Herdr's local `AGENTS.md` and [RECIPE.md](RECIPE.md), review both mods, copy the three entries below, check them and switch to `eldritch-shore`.

**By hand**, open Herdr's app home. The default is `~/.config/herdr-app` on all platforms, including `%USERPROFILE%\.config\herdr-app` on Windows. If set, use `HERDR_APP_HOME` first, then `XDG_CONFIG_HOME/herdr-app`.

Copy these entries to the same paths in that home. Keep the two mod folders intact.

- `mods/eldritch-shore/`
- `mods/eldritch-shore-tabs/`
- `layouts/eldritch-shore.json`

The layout contains its own colors. Leave your settings, keys and other folders in place. If a name is taken, check what owns it before replacing anything. For an update, save any local edits and replace only your previous Eldrich Herdr copies.

Run these commands from the **Herdr app home** with Herdr Desktop open.

```sh
herdr-app check mods/eldritch-shore
herdr-app check mods/eldritch-shore-tabs
herdr-app do layout.switch --name eldritch-shore
```

You can also select **Eldrich Herdr** with **Ctrl+Shift+L**. Use the same menu to switch back before removing those three entries.

## Using the shore

- Select a space to open its eye and show its cultists on the map.
- **Agents** lists agents and live helpers from every space. Each row shows the space below the name. Click a row to jump straight to its pane or preview a helper. Hover over a portrait in the folded sidebar for the same details.
- Hover over a cultist for its name, status and station. Select it to focus a pane or peek at a helper.
- Page arrows appear when a station fills up. Drag the divider to 300 px or less for a compact view. The register still lists the agents.
- The sidebar button folds the register into a narrow rail. In Settings → Look, choose **Hide** to collapse it completely. Restore it from the tab bar.
- In **Settings → Look → Cthulhu’s New Year hat**, choose **Off** to remove the hat or **Always** to keep it year-round. The default **Auto** shows it from December 15 through January 14, using your local date. Update both the layout JSON and the shore mod to get the control.

## License

The original code, documentation and artwork are under the [MIT License](LICENSE), including the Cthulhu and cultist animations. The tab strip is adapted from Herdr Desktop and keeps its [Apache 2.0 license](mods/eldritch-shore-tabs/LICENSE) and [notice](mods/eldritch-shore-tabs/NOTICE).
