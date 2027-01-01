// GLOW-0.9 — targeted, bounded, read-only container inspection.
// Reads only existing views. No allocation, hooks, writes, animation, attachment,
// removal, layer mutation, or respring.

log("[GLOW-0.9] START", "model=", device.model, "iOS=", device.system);

let visited = 0;
let matches = 0;
const MAX_VISITED = 60;
const MAX_WINDOW_DEPTH = 5;
const MAX_TARGET_DEPTH = 4;

function classNameOf(node) {
  try { return node.class().description(); }
  catch (e) { return "<class-error>"; }
}

function reportNode(node, path, depth, phase) {
  visited++;
  let frame = "<unavailable>";
  let bounds = "<unavailable>";
  let hidden = "<unavailable>";
  let alpha = "<unavailable>";
  let children = [];
  try { frame = node.frame(); } catch (e) { frame = "<frame-error>"; }
  try { bounds = node.bounds(); } catch (e) { bounds = "<bounds-error>"; }
  try { hidden = node.isHidden(); } catch (e) { hidden = "<hidden-error>"; }
  try { alpha = node.alpha(); } catch (e) { alpha = "<alpha-error>"; }
  try { children = node.subviews(); }
  catch (e) {
    log("[GLOW-0.9] subviews failed", "path=", path, "error=", String(e));
  }
  const count = Array.isArray(children) ? children.length : "<not-array>";
  log("[GLOW-0.9] NODE",
      "phase=", phase,
      "path=", path,
      "depth=", depth,
      "class=", classNameOf(node),
      "frame=", frame,
      "bounds=", bounds,
      "hidden=", hidden,
      "alpha=", alpha,
      "children=", count);
  return Array.isArray(children) ? children : [];
}

function inspectTarget(node, path, depth) {
  if (visited >= MAX_VISITED) return;
  const children = reportNode(node, path, depth, "target");
  if (depth >= MAX_TARGET_DEPTH) return;
  for (let i = 0; i < children.length && visited < MAX_VISITED; i++) {
    inspectTarget(children[i], path + "." + i, depth + 1);
  }
}

function findContainer(node, path, depth) {
  if (visited >= MAX_VISITED) return;
  const name = classNameOf(node);
  const children = reportNode(node, path, depth, "locate");
  if (name === "SBSystemApertureContainerView") {
    matches++;
    log("[GLOW-0.9] TARGET FOUND", "path=", path);
    for (let i = 0; i < children.length && visited < MAX_VISITED; i++) {
      inspectTarget(children[i], path + "." + i, 1);
    }
    return;
  }
  if (depth >= MAX_WINDOW_DEPTH) return;
  for (let i = 0; i < children.length && visited < MAX_VISITED; i++) {
    findContainer(children[i], path + "." + i, depth + 1);
  }
}

try {
  const windows = views("SBSystemApertureWindow");
  log("[GLOW-0.9] window count=", windows.length,
      "limits=", "visited", MAX_VISITED,
      "windowDepth", MAX_WINDOW_DEPTH,
      "targetDepth", MAX_TARGET_DEPTH);
  for (let i = 0; i < windows.length && i < 4 && visited < MAX_VISITED; i++) {
    findContainer(windows[i], "W" + i, 0);
  }
} catch (e) {
  log("[GLOW-0.9] query failed:", String(e));
}

log("[GLOW-0.9] END", "visited=", visited, "container matches=", matches);
