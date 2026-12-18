import { View, div, image } from "gpui-kit";
import { agents, terminals, spaces, focused, layoutOptions, props, run, window as herdrWindow } from "herdr";
import { collectAgents, assignSlots, pageCount, visibleAgents } from "./model.js";
import {
  stations, zones, environment, compactLayers, deepLayer, bars, map, compactAt,
  spans, bridgeGeometry, viewFrame, compactFrame, project, actorBoxes, inscription, channelRuins
} from "./world.js";
import { cue, deepViewports, hatBox, showNewYearHat } from "./tide.js";
import { shellBlock, frameWatch, palette } from "./order.js";

const art = "mods/eldritch-shore/assets/";
const place = (node, b) => node.absolute().left(b.x).top(b.y).w(b.w).h(b.h);
const draw = (prefix, b) => place(image(art + prefix + b.file + ".png"), b);

function ocean(width, height) {
  const scale = Math.max(width / map.width, height / map.height);
  const box = { file:"layers/ocean", w:Math.ceil(map.width*scale), h:Math.ceil(map.height*scale) };
  box.x = Math.round((width - box.w) / 2);
  box.y = Math.round((height - box.h) / 2);
  return draw("environment/", box);
}

function drawBridge(panel, layer, frame) {
  const { left, right, near, far, pieces } = bridgeGeometry(layer,frame);
  for (const [clip, imageBox] of [[left,near],[right,far]]) {
    const section = place(div().overflow_hidden(),clip);
    section.child(draw("environment/",{...imageBox,x:imageBox.x-clip.x,y:0}));
    panel.child(section);
  }
  for (const box of pieces) panel.child(draw("environment/",box));
}

function hitTarget(agent, box) {
  const station = stations[agent.status];
  return place(div(), box).id("shore-agent-" + agent.address).cursor_pointer()
    .tooltip(agent.name + " · " + station.label + " · " + station.place)
    .on_click(() => run(agent.pane ? "pane.focus" : "terminal.peek",
      agent.pane ? { pane:agent.pane } : { terminal:agent.address }));
}

export default class Shore extends View {
  init() {
    this.size = { width: 1538, height: 872 };
    this.space = null;
    this.slots = {};
    this.page = 0;
    this.deep = cue(0);
    this.eyeTimer = null;
  }

  // Only eye colour changes need a timer. The native players keep their frame
  // state across resizes, focus changes and late callbacks.
  schedule(cx) {
    const win = herdrWindow();
    if (this.eyeTimer || !win?.visible) return;
    this.eyeTimer = cx.timer.after(this.deep.ms, tick => {
      this.eyeTimer = null;
      const current = herdrWindow();
      if (!current?.visible) {
        this.deep = cue(0);
        return;
      }
      this.deep = cue(this.deep.next);
      tick.notify();
    });
  }

  render(cx) {
    const options = props() ?? {};
    if (options.role && options.role !== "watch") return shellBlock(options);
    const compact = this.size.height <= compactAt;
    this.schedule(cx);
    const all = spaces();
    const space = all.find(s => s.active) ?? all.find(s => s.id === focused()?.space);
    const id = space?.id ?? null;
    if (this.space !== id) {
      this.space = id;
      this.slots = {};
      this.page = 0;
    }
    const roster = collectAgents(agents(), terminals(), id, space?.tabs);
    this.slots = assignSlots(roster, zones, this.slots);
    const pages = pageCount(this.slots, zones);
    this.page = Math.min(this.page, pages - 1);
    const root = div().id("shore-watch").relative().size_full().overflow_hidden()
      .on_size_change((size, cx) => {
        if (size.width !== this.size.width || size.height !== this.size.height) {
          this.size = size;
          cx.notify();
        }
      });
    const width = Math.max(1, this.size.width - 2), height = Math.max(1, this.size.height - 2);
    const panel = div().relative().w(width).h(height).flex_none().overflow_hidden().bg(palette.canvas);
    panel.child(ocean(width,height));
    const frame = compact ? compactFrame(width,height) : viewFrame(width,height);
    if (!compact) {
      for (const box of channelRuins(frame)) panel.child(draw("environment/",box));
    }
    for (const layer of compact ? compactLayers : environment.slice(1)) {
      if (layer === deepLayer) {
        const box = project(layer, frame);
        for (const {file,id,clip,sprite} of deepViewports(box,this.deep.row)) {
          const section = place(div().overflow_hidden(),clip);
          section.child(place(image(art + file).id(id),sprite));
          panel.child(section);
        }
        if (showNewYearHat(layoutOptions().new_year_hat)) {
          const hat = image(art + "environment/overlays/new-year-hat.webp").id("shore-new-year-hat");
          panel.child(place(hat, hatBox(box)));
        }
      } else if (frame.halfGap >= 1 && spans[layer[0]]) drawBridge(panel,layer,frame);
      else panel.child(draw("environment/",project(layer,frame)));
    }
    if (compact) return root.child(frameWatch(panel));
    const runes = image(art + "environment/" + inscription[0] + ".webp").id("shore-inscription");
    panel.child(place(runes, project(inscription, frame)));
    const shown = visibleAgents(roster, this.slots, zones, this.page);
    const bodies = actorBoxes(shown, this.slots, frame);
    for (const {agent, box} of bodies) {
      // The native image player keeps its frame against this stable per-agent ID.
      panel.child(place(image(art + box.file).id("shore-body-" + agent.address), box.sprite));
    }
    panel.child(draw("environment/",project(bars,frame)));
    // Give clicks to the agent even when the cage bars are drawn over it.
    for (const {agent,box} of bodies) panel.child(hitTarget(agent,box));
    if (pages > 1) {
      const controls = div().absolute().top(7).right(12).flex().items_center().gap(6)
        .bg(palette.panel).border_1().border_color(palette.bronze).text_color(palette.text).text_size(12);
      const step = (label, delta) => div().id("shore-page-" + delta).px(7).cursor_pointer()
        .on_click((_, cx) => {
          this.page = Math.max(0, Math.min(this.page + delta, pages - 1));
          cx.notify();
        }).child(label);
      panel.child(controls.child(step("‹",-1)).child((this.page+1)+" / "+pages).child(step("›",1)));
    }
    return root.child(frameWatch(panel));
  }
}
