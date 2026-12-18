import { div, image, svg } from "gpui-kit";
import { agents, focused, layout, panes, run, setAgentOrder, shared, spaces, terminals } from "herdr";
import { agentDisplayName, sidebarAgents } from "./model.js";
import { stations } from "./world.js";

const art = "mods/eldritch-shore/assets/order/";
export const palette = {
  "canvas": "#051a20",
  "chrome": "#0a1f24",
  "panel": "#0e2428",
  "raised": "#193235",
  "hover": "#223d3d",
  "selected": "#23473b",
  "seam": "#324747",
  "bronze": "#885f43",
  "copper": "#d4a371",
  "text": "#e4deca",
  "muted": "#aec0b5",
  "dim": "#91a89f",
  "jade": "#85d7a7",
  "parchment": "#d9cfad",
  "ember": "#edb568",
  "red": "#ef9287",
  "blue": "#8dc2e6"
};
const { panel:ink, raised:enamel, bronze:brass, text:pale } = palette;
const statusText = Object.fromEntries(Object.entries(stations).map(([key, value]) => [key, value.label]));
const picture = (name, size) => image(art + name + ".png").size(size).flex_none();
const row = () => div().flex().items_center();
const title = (name, size) => div().font_family("Georgia").text_size(size).text_color(pale).truncate().child(name);

function portrait(size) {
  return picture("portrait", size);
}

function button(id, label, tip, onClick) {
  return row().id(id).w(26).h(23).justify_center().flex_none().cursor_pointer()
    .border_1().border_color(palette.bronze).bg(ink).text_color(pale).text_size(14)
    .hover(el => el.bg(palette.hover)).tooltip(tip)
    .on_click((_, cx) => { cx.stop_propagation(); onClick(); }).child(label);
}

const cornerNames = ["tl", "tr", "bl", "br"];
function corners(size, names = cornerNames) {
  return names.map(name => {
    let ornament = picture("corner-" + name, size).absolute();
    ornament = name[0] === "t" ? ornament.top(0) : ornament.bottom(0);
    return name[1] === "l" ? ornament.left(0) : ornament.right(0);
  });
}

function statusLabel(status) {
  return row().flex_none().gap(5)
    .child(div().size(6).rounded_full().bg(stations[status].ink))
    .child(div().text_size(11).text_color(stations[status].ink).child(statusText[status]));
}

function spaceEye(id, chosen) {
  // Reveal the eye from the centre without resizing the icon or moving the name.
  const lid = svg(art + "space-closed.svg").id("order-lid-" + id)
    .absolute().top(0).left(0).size(18).text_color("#bc8d62")
    .opacity(chosen ? 0 : 1).transition("opacity", chosen ? 70 : 140);
  const opening = row().id("order-eye-" + id).w(18).h(chosen ? 12 : 0).overflow_hidden()
    .transition("height", { duration: chosen ? 160 : 110, easing: "ease-in-out" })
    .child(svg(art + "space-open.svg").size(18).flex_none().text_color(palette.jade));
  return row().relative().size(18).flex_none().child(lid).child(opening);
}

function register() {
  const allSpaces = spaces();
  const focus = focused();
  const here = allSpaces.find(space => space.active)?.id ?? focus?.space;
  const current = focus?.shown ?? focus?.agent ?? focus?.terminal;
  const names = new Map(allSpaces.map(s => [s.id, s.name]));
  const roster = sidebarAgents(allSpaces, agents(), terminals(), shared("agents.sort") === "grouped");
  // Peek-only helpers have no pane to visit with the native navigation keys.
  setAgentOrder(roster.filter(a => a.pane).map(a => a.address));
  // Match sheet-side's own compact breakpoint, including a manually resized sidebar.
  const sidebar = layout()?.children?.find(node => node.id === "sidebar");
  const width = sidebar?.size?.px ?? 246;
  const folded = width < 160;
  const list = div().id("order-register-list").flex_1().min_h(0).overflow_y_scrollbar().px(folded ? 2 : 9);
  const section = name => row().h(33).gap(8).child(title(name, 17))
    .child(div().flex_1().h(1).bg(palette.seam));
  const spacesHead = folded ? row().h(33).justify_center() : section("Spaces");
  list.child(spacesHead.child(button("order-new-space", "+", "New space", () => run("space.new", {}))));
  for (const space of allSpaces) {
    const chosen = space.id === here;
    const entry = row().id("order-space-" + space.id).flex_none().h(34).gap(6).px(folded ? 0 : 8).cursor_pointer()
      .border_l(3).border_color(chosen ? palette.jade : palette.seam).bg(chosen ? palette.selected : ink)
      .hover(el => el.bg(palette.hover)).tooltip(space.name).accessibility_label(space.name)
      .on_click(() => run("space.select", {id:space.id}))
      .child(spaceEye(space.id, chosen));
    list.child(folded ? entry.justify_center().pr(3) : entry.child(title(space.name, 15)));
  }
  list.child(folded ? div().h(1).my(6).bg(palette.seam) : section("Agents · " + roster.length));
  for (const agent of roster) {
    const space = names.get(agent.space) || agent.space;
    const label = [space, agent.name, statusText[agent.status]].join(" · ");
    const entry = row().id("order-agent-" + agent.address).flex_none().h(43).gap(6).px(2).cursor_pointer()
      .bg(current === agent.address ? palette.selected : ink)
      .border_b(1).border_color(palette.seam).hover(el => el.bg(palette.hover))
      .tooltip(label).accessibility_label(label)
      .on_click(() => run(agent.pane ? "pane.focus" : "terminal.peek",
        agent.pane ? {pane:agent.pane} : {terminal:agent.address}));
    if (folded) {
      entry.justify_center().child(div().relative().size(32).child(portrait(32))
        .child(div().absolute().right(0).bottom(0).size(9).rounded_full()
          .border_1().border_color(ink).bg(stations[agent.status].ink)));
    } else {
      const details = div().flex().flex_col().flex_1().min_w(0)
        .child(title(agent.name, 14))
        .child(div().text_size(11).text_color(palette.muted).truncate().child(space));
      entry.child(portrait(32)).child(details)
        .child(width < 210 ? div().size(7).flex_none().rounded_full().bg(stations[agent.status].ink)
          : statusLabel(agent.status));
    }
    list.child(entry);
  }
  if (!roster.length && !folded) list.child(div().py(5).text_size(12).text_color(palette.muted).child("No active agents"));
  const head = div().relative().flex_none().flex().flex_col().items_center().justify_center()
    .h(folded ? 46 : 132).bg(palette.chrome).border_b(1).border_color(brass);
  if (folded) head.child(picture("eye-small", 32));
  else head.child(picture("eye", 92)).child(title("Eldrich Herdr", 21)).children(corners(27));
  const panel = div().relative().size_full().flex().flex_col().bg(ink).border_1().border_color(brass)
    .child(head).child(list);
  return folded ? panel : panel.children(corners(25, ["bl", "br"]));
}

function paneHeader(id) {
  const pane = panes().find(candidate => candidate.pane === id);
  const header = row().size_full().gap(8).px(7).bg(pane?.focused ? palette.selected : enamel)
    .border_b(1).border_color(pane?.focused ? palette.copper : brass);
  if (!pane) return header;
  const focus = focused();
  const address = focus?.pane === id && focus.shown ? focus.shown : pane.terminal;
  const terminal = address ? terminals().find(t => t.address === address) : null;
  const agent = address ? agents().find(a => a.address === address) : null;
  const status = terminal?.status === "error" ? "error" : agent?.status ?? terminal?.status ?? pane.status;
  const isCultist = Boolean(agent || terminal?.parent || pane.status || terminal?.program?.agent)
    && Object.hasOwn(statusText, status);
  const tab = agent && spaces().find(space => space.id === agent.space)?.tabs?.find(tab => tab.id === agent.tab);
  const name = isCultist
    ? agentDisplayName(agent, terminal, tab, address === pane.terminal ? pane : null)
    : pane.name || terminal?.name || pane.program?.name || pane.title;
  header.id("order-head-" + id).on_click(() => run("pane.focus", {pane:id}));
  header.child(isCultist ? portrait(32) : picture("eye-small", 29))
    .child(title(name || "Terminal", 16));
  if (isCultist) header.child(statusLabel(status));
  header.child(div().min_w(0).flex_1().truncate().text_size(11).text_color(palette.dim).child(pane.cwd || ""));
  for (const [label, tip, command, args] of [
    ["◫", "Split right", "pane.split", {direction:"right"}],
    ["⊟", "Split down", "pane.split", {direction:"down"}],
    ["□", "Toggle zoom", "pane.zoom", {}], ["×", "Close pane", "pane.close", {}]
  ]) header.child(button([id, command, args.direction].filter(Boolean).join("-"), label, tip,
    () => run(command, {pane:id, ...args})));
  return header;
}

function rail(side) {
  const horizontal = side === "top" || side === "bottom";
  const colors = [palette.panel, palette.bronze, palette.copper, "#513d30", palette.seam, palette.canvas];
  const reverse = side === "bottom" || side === "right";
  const el = div().size_full().relative().flex().bg(ink);
  if (horizontal) el.flex_col();
  if (side === "bottom") el.justify_end();
  for (const c of reverse ? colors.slice().reverse() : colors) {
    const line = div().bg(c).flex_none();
    el.child(horizontal ? line.w_full().h(1) : line.h_full().w(1));
  }
  if (horizontal) {
    el.children(corners(14, side === "top" ? ["tl", "tr"] : ["bl", "br"]));
  }
  return el;
}

export function shellBlock(options) {
  if (options.role === "register") return register();
  if (options.role === "pane") return paneHeader(options.pane);
  if (options.role === "rail") return rail(options.side);
  return null;
}

export function frameWatch(scene) {
  const frame = div().size_full().flex().flex_col().relative().overflow_hidden().bg(ink)
    .border_1().border_color(brass);
  return frame.child(scene).children(corners(24));
}

