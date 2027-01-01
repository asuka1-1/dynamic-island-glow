// GLOW-0.8 — bounded, read-only Dynamic Island view-tree probe.
// No allocations, hooks, writes, animations, attachment, removal, or respring.

log("[GLOW-0.8] START", "model=", device.model, "iOS=", device.system);

let totalNodes = 0;
const MAX_NODES = 80;
const MAX_DEPTH = 5;

function inspectNode(node, path, depth) {
  if (totalNodes >= MAX_NODES) {
    return;
  }
  totalNodes++;

  let className = "<unavailable>";
  let frame = "<unavailable>";
  let bounds = "<unavailable>";
  let hidden = "<unavailable>";
  let alpha = "<unavailable>";

  try { className = node.class().description(); }
  catch (e) { className = "<class-error>"; }

  try { frame = node.frame(); }
  catch (e) { frame = "<frame-error>"; }

  try { bounds = node.bounds(); }
  catch (e) { bounds = "<bounds-error>"; }

  try { hidden = node.isHidden(); }
  catch (e) { hidden = "<hidden-error>"; }

  try { alpha = node.alpha(); }
  catch (e) { alpha = "<alpha-error>"; }

  let children = [];
  let childCount = "<unavailable>";
  try {
    children = node.subviews();
    childCount = children.length;
  } catch (e) {
    log("[GLOW-0.8] subviews failed", "path=", path, "error=", String(e));
  }

  log("[GLOW-0.8] NODE",
      "path=", path,
      "depth=", depth,
      "class=", className,
      "frame=", frame,
      "bounds=", bounds,
      "hidden=", hidden,
      "alpha=", alpha,
      "children=", childCount);

  if (depth >= MAX_DEPTH || !Array.isArray(children)) {
    return;
  }

  for (let i = 0; i < children.length && totalNodes < MAX_NODES; i++) {
    inspectNode(children[i], path + "." + i, depth + 1);
  }
}

try {
  const windows = views("SBSystemApertureWindow");
  log("[GLOW-0.8] window count=", windows.length,
      "limits=", "depth", MAX_DEPTH, "nodes", MAX_NODES);

  for (let i = 0; i < windows.length && i < 4 && totalNodes < MAX_NODES; i++) {
    inspectNode(windows[i], "W" + i, 0);
  }
} catch (e) {
  log("[GLOW-0.8] window query failed:", String(e));
}

log("[GLOW-0.8] END", "nodes inspected=", totalNodes,
    "limit=", MAX_NODES);
