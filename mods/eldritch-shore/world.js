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
  ["layers/cage", 1007, 0, 604, 399],
  ["layers/bridge-cage-pier", 1288, 290, 138, 158],
  ["layers/bonfire", -119, 323, 655, 422],
  ["layers/altar", 425, 503, 686, 413],
  ["layers/pier", 1037, 352, 638, 498],
  // The whirlpool sits behind the banks, the extended claws reach over them.
  deepLayer,
];
export const compactLayers = environment.filter(layer => layer[0] === "layers/vortex" || layer === deepLayer);
export const bars = ["overlays/cage-front", 1111, 73, 396, 140];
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
  idle: { label: "Idle", place: "Camp", bank: -1, ink: "#8dc2e6", single: 102, crowd: 58 },
  working: { label: "Working", place: "Altar", bank: 0, ink: "#85d7a7", single: 124, crowd: 71 },
  blocked: { label: "Blocked", place: "Cage", bank: 1, ink: "#edb568", single: 104, crowd: 52 },
  done: { label: "Done", place: "Pier", bank: 1, ink: "#d9cfad", single: 120, crowd: 70 },
  error: { label: "Error", place: "Bonfire", bank: -1, ink: "#ef9287", single: 110, crowd: 62 },
};
// The front rail has eleven bays. The two sloping side walls take up the
// outermost bays in the back row. Fill from the middle towards the sides.
const columns = [0,-2,2,-4,4,-1,1,-3,3,-5,5];
const cageRow = (y, count) => columns.slice(0,count).map(i => [1309 + 34*i, y]);
export const zones = {
  idle: [[214,214],[285,214],[143,214],[361,201],[105,174],
         [180,161],[248,161],[320,172],[15,203],[405,183]],
  working: [[768,720],[672,726],[864,726],[585,725],[951,725],
            [628,679],[716,672],[820,672],[908,679],[816,761]],
  done: [[1331,555],[1256,542],[1404,577],[1465,585],[1193,550],
         [1301,496],[1368,508],[1430,531],[1290,583],[1356,616]],
  // Kneel along the outer arc, leaving the brazier and its carved rim visible.
  error: [[342,563],[68,563],[377,509],[33,509],[173,618],
         [346,456],[113,600],[297,600],[64,456],[237,618]],
  blocked: [...cageRow(195,11), ...cageRow(143,9)],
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

export function project([file, x, y, w, h], frame, bank = banks[file] ?? 0) {
  const offset = frame.x + bank * (frame.halfGap ?? 0);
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

// A small group can use the full height of the opening. Check the actual
// occupied slots because an agent can retain a rear seat as others leave.
export function cageHeight(shown) {
  const prisoners = shown.filter(a => a.status === "blocked");
  if (prisoners.length <= 1) return stations.blocked.single;
  if (prisoners.some(({point:[x,y]}) => y !== zones.blocked[0][1] ||
      x-42 < bars[1] || x+42 > bars[1]+bars[3])) return stations.blocked.crowd;
  const xs = prisoners.map(a => a.point[0]).sort((a,b) => a-b);
  return xs.some((x,i) => i>0 && x-xs[i-1]<68) ? 62 : 84;
}

export function actorBox(agent, count, frame, slotIndex = 0, blockedHeight = stations.blocked.crowd) {
  // A lone survivor can still own an outer or back-row slot after others leave.
  const [x,y] = agent.status === "blocked" && count === 1 ? zones.blocked[0] : agent.point;
  const station = stations[agent.status];
  const h = count === 1 ? station.single : agent.status === "blocked" ? blockedHeight : station.crowd;
  let file = `actors/${agent.status}.png`;
  if (agent.status === "idle") file = `actors/idle-${slotIndex % 3}.webp`;
  if (agent.status === "working") file = `actors/working-${altarView(x)}.webp`;
  if (agent.status === "blocked") file = `actors/wave-${slotIndex % 3}.webp`;
  if (agent.status === "done") file = `actors/scroll-${slotIndex % 3}.webp`;
  if (agent.status === "error") file = `actors/madness-${slotIndex % 3}.webp`;
  const unit = h / 512;
  const box = project([file, x - 128 * unit, y - 496 * unit, 256 * unit, h], frame, station.bank);
  if (agent.status === "working") {
    // The effect extends 192 source units to either side and 160 above.
    // Keep the 256 × 512 hit target and foot anchor shared with the other states.
    box.sprite = project([file, x - 320 * unit, y - 656 * unit, 640 * unit, 672 * unit], frame, station.bank);
  } else if (agent.status === "blocked") {
    // Let the hands sweep past the click target without moving the feet.
    box.sprite = project([file, x - 256 * unit, y - 528 * unit, h, 544 * unit], frame, station.bank);
  } else if (agent.status === "done") {
    // The scroll and its light extend 80 units past each side of the costume.
    box.sprite = project([file, x - 208 * unit, y - 496 * unit, 416 * unit, h], frame, station.bank);
  } else if (agent.status === "error") {
    // Keep the halo outside the hit target and the knees on the old slot.
    box.sprite = project([file, x - 256 * unit, y - 488 * unit, h, h], frame, station.bank);
  }
  return box;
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
