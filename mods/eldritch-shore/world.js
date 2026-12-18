// Coordinates use the original 1536 × 870 map. Restored shorelines extend beyond it.
export const map = { width: 1536, height: 870 };
export const compactAt = 300;
export const deepLayer = ["layers/cthulhu", 416, 0, 704, 480];
// These silhouettes follow the outside of the two banks and sit behind the playable islands.
const shoreRuins = [
  ["layers/sentinel", -210, 8, 176, 199],
  ["layers/obelisks", -180, 218, 147, 198],
  ["layers/stairs", -214, 653, 200, 224],
  ["layers/oracle", 1540, 8, 205, 218],
  ["layers/palm", 1588, 251, 146, 194],
  ["layers/portal", 1600, 736, 150, 168],
];
export const environment = [
  ["layers/ocean", 0, 0, 1536, 870],
  ["layers/sea-stacks", -43, 10, 1321, 904],
  ...shoreRuins,
  ["layers/vortex", 416, 211, 704, 334],
  ["layers/bridge-fire-altar", 315, 596, 241, 173],
  ["layers/bridge-altar-pier", 994, 586, 244, 176],
  ["layers/camp", -92, 28, 611, 306],
  // The bridge sits on the camp steps and disappears behind the firepit's rear parapet.
  ["layers/bridge-camp-fire", 166, 311, 84, 87],
  // Leave room under the roof for two full-height rows, even with raised hands.
  ["layers/cage", 936, 0, 746, 499],
  ["layers/bridge-cage-pier", 1288, 352, 138, 96],
  ["layers/bonfire", -119, 323, 655, 422],
  ["layers/altar", 425, 503, 686, 413],
  ["layers/pier", 1037, 352, 638, 498],
  // The whirlpool sits behind the banks, the extended claws reach over them.
  deepLayer,
];
export const compactLayers = environment.filter(layer => layer[0] === "layers/vortex" || layer === deepLayer);
export const bars = ["overlays/cage-front", 1064, 91, 489, 175];
export const inscription = ["overlays/inscription", 1217, 548, 386, 134];
export const banks = {
  ...Object.fromEntries(shoreRuins.map(([name,x]) => [name, x < 0 ? -1 : 1])),
  "overlays/inscription": 1,
  "layers/bridge-camp-fire": -1, "layers/camp": -1, "layers/bonfire": -1,
  "layers/bridge-cage-pier": 1, "layers/cage": 1, "layers/pier": 1, "overlays/cage-front": 1,
};
export const spans = {
  "layers/bridge-fire-altar": { cut:112, tile:106, from:-1, to:0 },
  "layers/bridge-altar-pier": { cut:76, tile:108, from:0, to:1 },
};
export const stations = {
  idle: { label: "Idle", place: "Camp", bank: -1, ink: "#8dc2e6", height: 102 },
  working: { label: "Working", place: "Altar", bank: 0, ink: "#85d7a7", height: 124 },
  blocked: { label: "Blocked", place: "Cage", bank: 1, ink: "#edb568", height: 104 },
  done: { label: "Done", place: "Pier", bank: 1, ink: "#d9cfad", height: 120 },
  error: { label: "Error", place: "Bonfire", bank: -1, ink: "#ef9287", height: 110 },
};
// Adjacent slots leave at least this much room for a click target. Sprites
// and their effects can extend further without stealing a neighbour's clicks.
const targetWidth = 42;
// The front rail has eleven bays. The two sloping side walls take up the
// outermost bays in the back row. Fill from the middle towards the sides.
const columns = [0,-2,2,-4,4,-1,1,-3,3,-5,5];
const cageRow = (y, count) => columns.slice(0,count).map(i => [1309 + targetWidth*i, y]);
export const zones = {
  idle: [[214,214],[298,214],[130,214],[382,206],[27,194],
         [172,155],[256,155],[340,165],[85,155],[424,169]],
  working: [[768,720],[664,726],[872,726],[560,725],[976,725],
            [612,663],[716,660],[820,660],[924,663],[820,790]],
  done: [[1331,555],[1245,534],[1417,570],[1503,597],[1159,519],
         [1288,483],[1374,490],[1460,520],[1288,608],[1374,647]],
  // Kneel along the outer arc, leaving the brazier and its carved rim visible.
  error: [[365,551],[45,551],[410,480],[0,480],[164,618],
          [323,445],[87,445],[246,618],[88,608],[322,608]],
  blocked: [...cageRow(250,11), ...cageRow(205,9)],
};

const outerReach = Math.max(0, ...environment.map(([, x, , w]) => Math.max(-x, x + w - map.width)));
const minY = Math.min(0, ...environment.map(([, , y]) => y));
const maxY = Math.max(map.height, ...environment.map(([, , y, , h]) => y + h));

export function waterMargin(width) {
  return Math.min(width / 4, Math.max(24, Math.min(48, width * 0.03)));
}

export function viewFrame(width, height) {
  const margin = waterMargin(width);
  const availableHeight = height - 2 * Math.min(12, height * 0.025);
  const scale = Math.min((width - 2 * margin) / (map.width + 2 * outerReach), availableHeight / (maxY - minY));
  const x = (width - map.width * scale) / 2;
  const y = (height - (maxY - minY) * scale) / 2 - minY * scale;
  const halfGap = Math.max(0, x - margin - outerReach * scale);
  return { scale, x, y, halfGap };
}

function bankOffset(frame, bank) {
  return frame.x + bank * (frame.halfGap ?? 0);
}

export function project([file, x, y, w, h], frame, bank = banks[file] ?? 0) {
  const offset = bankOffset(frame, bank);
  // Round both edges. Adjacent images must meet on fractional Windows DPI scales.
  const left = Math.round(offset + x * frame.scale);
  const top = Math.round(frame.y + y * frame.scale);
  return { file, x:left, y:top,
    w: Math.max(1, Math.round(offset + (x + w) * frame.scale) - left),
    h: Math.max(1, Math.round(frame.y + (y + h) * frame.scale) - top) };
}

// Fill newly exposed water between the fixed vortex and the moving banks.
// Spires stay upright even when a bridge spans several screens.
export function channelRuins(frame) {
  const gap = frame.halfGap / frame.scale;
  const result = [];
  if (gap < 155) return result;
  const count = Math.min(4, Math.max(1, Math.floor(gap / 400)));
  const forms = [
    ["towers",182,218], ["orrery",161,175],
    ["portal",150,168], ["stairs",200,224],
    ["sentinel",176,199], ["oracle",205,218],
    ["obelisks",147,198], ["palm",146,194]
  ];
  for (let i=0; i<count; i++) {
    for (const side of [-1,1]) {
      const index = 2*i + (side===1 ? 1 : 0);
      const size = Math.min(1.26, gap / (count*271));
      const distance = 304 + gap*(i+0.5)/count;
      function place(form, x, bottom, scale) {
        const [name,w,h] = form;
        const centre = 768 + side*x;
        result.push(project(["layers/"+name,centre-w*scale/2,bottom-h*scale,w*scale,h*scale],frame,0));
      }
      const high = (i%2 === 0) === (side>0);
      place(forms[index], distance, high ? 295 : 462, size);
      if (gap / count > 300 && (i===0 || high)) {
        place(forms[(index+7)%forms.length], distance+gap*0.19/count, high ? 570 : 182, 0.65);
      }
      // The fixed rocks on the west side reach further under the bridge.
      if (i%2===0 && distance > (side<0 ? 730 : 443)) {
        place(forms[(index+5)%forms.length], distance+99, 900-i*12, 0.65+i*0.04);
      }
    }
  }
  return result;
}

export function compactFrame(width, height) {
  // Frame the wings and the vortex together in the same coordinates as the full map.
  const scale = Math.min((width - 2 * waterMargin(width)) / 704, height / 545);
  return { scale, x: width / 2 - 768 * scale, y: height / 2 - 272.5 * scale };
}

// A negative turn looks up and left, a positive one up and right.
// The stationary altar and Cthulhu share the same world-space centre line.
export const altarViews = [
  {turn:0, phase:0},
  {turn:25, phase:1}, {turn:-25, phase:2},
  {turn:44, phase:2}, {turn:-44, phase:1}
];

export function altarView(x) {
  const toward = map.width / 2 - x;
  if (Math.abs(toward) <= 16) return 0;
  const near = Math.abs(toward) < 120;
  return toward > 0 ? (near ? 1 : 3) : (near ? 2 : 4);
}

// Source width, height and foot position in units of a 512-high costume.
// Include the extra space for the raised arms, scrolls and halos.
const spriteMetrics = {
  idle: [256, 512, 496],
  working: [640, 672, 656],
  blocked: [512, 544, 528],
  done: [416, 512, 496],
  error: [512, 512, 488],
};

function actorBox(agent, frame, slotIndex) {
  const [x,y] = agent.point;
  const station = stations[agent.status];
  const h = station.height;
  let file = `actors/${agent.status}.png`;
  if (agent.status === "idle") file = `actors/idle-${slotIndex % 3}.webp`;
  if (agent.status === "working") file = `actors/working-${altarView(x)}.webp`;
  if (agent.status === "blocked") file = `actors/wave-${slotIndex % 3}.webp`;
  if (agent.status === "done") file = `actors/scroll-${slotIndex % 3}.webp`;
  if (agent.status === "error") file = `actors/madness-${slotIndex % 3}.webp`;
  const unit = h / 512;
  const box = project([file, x - targetWidth/2, y - 496 * unit, targetWidth, h], frame, station.bank);
  // Round the sprite size independently of its position. Rounding both edges
  // as for map tiles would make adjacent slots differ by a pixel at some DPIs.
  const [width, height, feet] = spriteMetrics[agent.status];
  const px = unit * frame.scale;
  const centre = bankOffset(frame, station.bank) + x * frame.scale;
  const above = Math.round(feet * px);
  const below = Math.round((height - feet) * px);
  box.sprite = {
    file, x:Math.round(centre - width * px / 2), y:Math.round(frame.y + y * frame.scale) - above,
    w:Math.max(1, Math.round(width * px)), h:Math.max(1, above + below),
  };
  return box;
}

export function actorBoxes(shown, slots, frame) {
  // visibleAgents returns the back row first. Only the exposed part of a
  // rear cultist should receive clicks when a front seat is occupied.
  const cage = new Map();
  return shown.map(agent => {
    const box = actorBox(agent, frame, slots[agent.address].index);
    if (agent.status === "blocked") {
      const column = agent.point[0];
      const rear = cage.get(column);
      if (rear) rear.h = Math.max(1, box.y - rear.y);
      cage.set(column, box);
    }
    return {agent, box};
  });
}

// Keep both original bridge landings. The extra run repeats level stone arches
// between them, so the islands can follow the window edges without distorting.
export function bridgeGeometry(layer, frame) {
  const [file,x,y,w,h] = layer;
  const { cut, tile, from, to } = spans[file];
  const near = project(layer, frame, from), far = project(layer, frame, to);
  const left = project([file,x,y,cut,h], frame, from);
  const right = project([file,x+cut,y,w-cut,h], frame, to);
  const start = left.x + left.w, end = right.x;
  const distance = Math.max(0, end-start);
  const count = Math.max(1,Math.round(distance / (tile * frame.scale)));
  const pieces = [];
  for (let n=0; distance && n<count; n++) {
    const l = Math.round(start + distance*n/count), r = Math.round(start + distance*(n+1)/count);
    if (r>l) pieces.push({file:file+"-span",x:l,y:near.y,w:r-l,h:near.h});
  }
  return { left, right, near, far, pieces };
}
