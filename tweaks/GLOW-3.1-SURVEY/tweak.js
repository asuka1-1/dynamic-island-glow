// GLOW-3.1 — bounded, read-only Dynamic Island geometry survey.
// No overlay, no view/layer mutation, no hooks, no frame() reads.
// Run once while moving between compact, expanded, and dragged states.
// Stops itself after 24 seconds.

const TAG = "[GLOW-3.1-SURVEY]";
const DURATION = 24.0;
const INTERVAL = 0.25;
const MAX_NODES = 320;
const MAX_DEPTH = 8;
let timer = null;
let startedAt = Date.now();
let tick = 0;
let previous = {};
let stopped = false;

function className(v) {
  try { return String(v.class().description()); } catch (e) { return "?"; }
}
function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
function rect4(v) {
  if (!Array.isArray(v) || v.length !== 4) return null;
  const a = v.map(Number);
  return a.every(Number.isFinite) ? a : null;
}
function safeCall(obj, method) {
  try {
    if (!obj || !obj.respondsToSelector_(method)) return null;
    return obj[method.replace(/:/g, "_")]();
  } catch (e) { return null; }
}
function findContainer() {
  const wins = views("SBSystemApertureWindow");
  const matches = [];
  function walk(v, depth) {
    if (!v || depth > 6 || matches.length > 4) return;
    if (className(v) === "SBSystemApertureContainerView") {
      const p = v.superview();
      if (p && className(p) === "SBFTouchPassThroughView")
        matches.push({ view: v, parent: p });
      return;
    }
    let kids = [];
    try { kids = v.subviews(); } catch (e) {}
    if (!Array.isArray(kids)) return;
    for (let i = 0; i < kids.length && i < 100; i++) walk(kids[i], depth + 1);
  }
  for (let i = 0; i < wins.length && i < 4; i++) walk(wins[i], 0);
  return matches.length === 1 ? matches[0] : null;
}
function stop(reason) {
  if (stopped) return;
  stopped = true;
  if (timer) { try { timer(); } catch (e) {} timer = null; }
  log(TAG + " STOP reason=" + reason + " samples=" + tick);
}
function inspect(root, parent) {
  const records = [];
  let visited = 0;
  function walk(v, path, depth) {
    if (!v || depth > MAX_DEPTH || visited >= MAX_NODES) return;
    visited++;
    const name = className(v);
    const b = rect4(safeCall(v, "bounds"));
    const hidden = safeCall(v, "isHidden");
    const alpha = num(safeCall(v, "alpha"));
    let radius = null, layerName = "?";
    try {
      const l = v.layer();
      layerName = className(l);
      radius = num(safeCall(l, "cornerRadius"));
    } catch (e) {}
    const named = /Border|Shape|Capsule|Aperture/i.test(name);
    const capsuleSized = b && b[2] >= 45 && b[2] <= 420 && b[3] >= 14 && b[3] <= 110;
    const rounded = radius !== null && radius >= 1 && capsuleSized;
    if (named || rounded) {
      const converted = b ? rect4(safeCall(v, "convertRect:toView:") /* selector probe only */) : null;
      let inParent = null;
      try {
        if (b && v.respondsToSelector_("convertRect:toView:"))
          inParent = rect4(v.convertRect_toView_(b, parent));
      } catch (e) {}
      records.push({
        key: path, name, layerName, hidden: hidden === null ? "?" : !!hidden,
        alpha, bounds: b, radius, parentRect: inParent,
        convertedSelector: converted !== null
      });
    }
    let kids = [];
    try { kids = v.subviews(); } catch (e) {}
    if (!Array.isArray(kids)) return;
    for (let i = 0; i < kids.length && i < 80; i++)
      walk(kids[i], path + "." + i, depth + 1);
  }
  walk(root, "root", 0);
  return { records, visited };
}
function sample() {
  if (stopped) return;
  tick++;
  if ((Date.now() - startedAt) / 1000 >= DURATION) {
    stop("time-limit");
    return;
  }
  try {
    const found = findContainer();
    if (!found) {
      if (tick === 1 || tick % 8 === 0)
        log(TAG + " container-match-failed tick=" + tick);
      return;
    }
    const result = inspect(found.view, found.parent);
    const now = {};
    let changed = 0;
    for (let i = 0; i < result.records.length; i++) {
      const r = result.records[i];
      const line = JSON.stringify(r);
      now[r.key] = line;
      if (previous[r.key] !== line) {
        log(TAG + " tick=" + tick + " " + line);
        changed++;
      }
    }
    previous = now;
    if (tick === 1 || tick % 8 === 0)
      log(TAG + " SAMPLE tick=" + tick + " visited=" + result.visited +
          " candidates=" + result.records.length + " changed=" + changed);
  } catch (e) {
    log(TAG + " ERROR tick=" + tick + " " + String(e));
  }
}
log(TAG + " START model=" + device.model + " iOS=" + device.system +
    " duration=" + DURATION + "s interval=" + INTERVAL + "s");
sample();
timer = every(INTERVAL, sample);
