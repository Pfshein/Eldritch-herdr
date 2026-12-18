import { deepLayer } from "./world.js";

// Every track plays a whole breath. The lower strip is identical in both
// eye colours. Keep its two overlap rows for filtering at fractional scales.
export const tide = {
  frames:180, ms:6000, x:88, y:48, width:528, height:416,
  waterline:336, bleed:2,
};
const bodyHeight = tide.waterline + tide.bleed;
const foamHeight = tide.height - tide.waterline + tide.bleed;
export const tracks = [
  {file:"environment/layers/deep-breath.webp", id:"shore-breath", height:2*bodyHeight},
  {file:"environment/layers/deep-foam.webp", id:"shore-foam", height:foamHeight},
];

export function showNewYearHat(mode, today = new Date()) {
  if (mode !== "auto") return mode === "always";
  const month = today.getMonth(), day = today.getDate();
  return (month === 11 && day >= 15) || (month === 0 && day <= 14);
}

// Attach to the full creature frame, above the crop used by both eye colours.
// The hat's native six-second loop follows the crown through one breath.
export function hatBox(box) {
  const sx = box.w / deepLayer[3], sy = box.h / deepLayer[4];
  return {x:box.x + 263*sx, y:box.y + 7*sy, w:224*sx, h:158*sy};
}

// Only the eye colour uses a timer. It changes the crop of the same playing
// image, leaving its native frame index intact even if the callback is late.
const firstPulse = 60_000;
const period = 120_000;
export function cue(at = 0) {
  const phase = (at + period - firstPulse) % period;
  const pulse = phase < tide.ms;
  const ms = (pulse ? tide.ms : period) - phase;
  return {row:pulse ? 1 : 0, ms, next:at + ms};
}

// Both clips meet at a shared edge. Extra source rows on either side provide
// neighbouring pixels for filtering at fractional scales without double paint.
export function deepViewports(box, row) {
  const sx = box.w / deepLayer[3], sy = box.h / deepLayer[4];
  const x = box.x + tide.x*sx, y = box.y + tide.y*sy, w = tide.width*sx;
  // The first nine rows are empty in both poses. Inset the viewport into
  // that margin so filtering cannot sample water above the red-eyed pose.
  const top = y + 6*sy;
  const edge = Math.round(y + tide.waterline*sy);
  const foamY = y + (tide.waterline-tide.bleed)*sy;
  return [
    { ...tracks[0], clip:{x,y:top,w,h:edge-top},
      sprite:{x:0, y:y-top-row*bodyHeight*sy, w, h:tracks[0].height*sy} },
    { ...tracks[1], clip:{x,y:edge,w,h:y+tide.height*sy-edge},
      sprite:{x:0, y:foamY-edge, w, h:tracks[1].height*sy} },
  ];
}
