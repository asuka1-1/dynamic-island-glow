// GLOW-3.2 — bounded, read-only Core Animation observation.
// Development-only diagnostic package. No hooks, overlays, setters, animation changes, or global hook-gate calls.
// Exact candidate class only; bounded tree walk; 12 seconds maximum.

const TAG = "[GLOW-3.2-CA]";
const DURATION = 12.0;
const INTERVAL = 0.5;
const MAX_NODES = 320;
const MAX_DEPTH = 8;
const TARGET_CLASS = "_SBSystemApertureContentBorderView";
let timer = null;
let startedAt = Date.now();
let tick = 0;
let previous = "";
let stopped = false;
let errors = 0;

function cn(obj) {
  try { return String(obj.class().description()); } catch (e) { return "?"; }
}
function rect4(value) {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const a = value.map(Number);
  return a.every(Number.isFinite) ? a : null;
}
function point2(value) {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const a = value.map(Number);
  return a.every(Number.isFinite) ? a : null;
}
function safeCall(obj, method, args) {
  try {
    if (!obj || !obj.respondsToSelector_(method)) return null;
    const fn = method.replace(/:/g, "_");
    return obj[fn](...(args || []));
  } catch (e) { return null; }
}
function stop(reason) {
  if (stopped) return;
  stopped = true;
  if (timer) { try { timer(); } catch (e) {} timer = null; }
  log(TAG + " STOP reason=" + reason + " samples=" + tick);
}
function findTarget() {
  const wins = views("SBSystemApertureWindow");
  let visited = 0;
  const matches = [];
  function walk(v, path, depth) {
    if (!v || depth > MAX_DEPTH || visited >= MAX_NODES || matches.length > 2) return;
    visited++;
    if (cn(v) === TARGET_CLASS) {
      matches.push({ view: v, parent: safeCall(v, "superview"), path });
      return;
    }
    const kids = safeCall(v, "subviews");
    if (!Array.isArray(kids)) return;
    for (let i = 0; i < kids.length && i < 80; i++)
      walk(kids[i], path + "." + i, depth + 1);
  }
  for (let i = 0; i < wins.length && i < 4; i++)
    walk(wins[i], "W" + i, 0);
  return { matches, visited };
}
function names(value) {
  if (!Array.isArray(value)) return null;
  return value.slice(0, 12).map(x => String(x));
}
function sample() {
  if (stopped) return;
  tick++;
  if ((Date.now() - startedAt) / 1000 >= DURATION) {
    stop("time-limit");
    return;
  }
  try {
    const found = findTarget();
    if (found.matches.length !== 1) {
      const line = JSON.stringify({
        state: found.matches.length === 0 ? "target-not-found" : "ambiguous-target",
        matches: found.matches.length, visited: found.visited
      });
      if (line !== previous) { log(TAG + " " + line); previous = line; }
      errors = 0;
      return;
    }
    const item = found.matches[0];
    const view = item.view;
    const parent = item.parent;
    const viewBounds = rect4(safeCall(view, "bounds"));
    const viewParentRect = viewBounds && parent
      ? rect4(safeCall(view, "convertRect:toView:", [viewBounds, parent])) : null;

    const model = safeCall(view, "layer");
    const modelBounds = rect4(safeCall(model, "bounds"));
    const modelPosition = point2(safeCall(model, "position"));
    const modelKeys = names(safeCall(model, "animationKeys"));

    const presentation = safeCall(model, "presentationLayer");
    const presentationBounds = rect4(safeCall(presentation, "bounds"));
    const presentationPosition = point2(safeCall(presentation, "position"));
    const presentationKeys = names(safeCall(presentation, "animationKeys"));

    const parentLayer = parent ? safeCall(parent, "layer") : null;
    const presentationParentLayer = parentLayer
      ? safeCall(parentLayer, "presentationLayer") : null;
    const modelParentRect = modelBounds && parentLayer
      ? rect4(safeCall(model, "convertRect:toLayer:", [modelBounds, parentLayer])) : null;
    const presentationParentRect = presentationBounds && presentation && presentationParentLayer
      ? rect4(safeCall(presentation, "convertRect:toLayer:", [presentationBounds, presentationParentLayer])) : null;

    const record = {
      tick, path: item.path, class: cn(view), visited: found.visited,
      viewBounds, viewParentRect,
      modelBounds, modelPosition, modelAnimationKeys: modelKeys,
      presentationAvailable: !!presentation,
      presentationBounds, presentationPosition, presentationAnimationKeys: presentationKeys,
      modelParentRect, presentationParentRect
    };
    const line = JSON.stringify(record);
    if (line !== previous) {
      log(TAG + " " + line);
      previous = line;
    }
    errors = 0;
    if (tick === 1 || tick % 4 === 0)
      log(TAG + " HEARTBEAT tick=" + tick + " visited=" + found.visited +
          " presentation=" + (!!presentation));
  } catch (e) {
    errors++;
    log(TAG + " ERROR tick=" + tick + " count=" + errors + " " + String(e));
    if (errors >= 3) stop("repeated-exception");
  }
}

log(TAG + " START model=" + device.model + " iOS=" + device.system +
    " duration=" + DURATION + "s interval=" + INTERVAL + "s target=" + TARGET_CLASS);
sample();
timer = every(INTERVAL, sample);
