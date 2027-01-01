// GLOW-1.7 — read-only selector capability probe.
// Checks runtime selector availability on existing aperture containers and parents.
// It NEVER invokes insertion, allocates objects, changes properties, or animates.

log("[GLOW-1.7] START", "model=", device.model, "iOS=", device.system);

function clsName(view) {
  try { return view.class().description(); }
  catch (e) { return "<class-unavailable>"; }
}
function read(view, selector, label) {
  try {
    const value = view[selector]();
    return value === null ? "null" : String(value);
  } catch (e) {
    return "<" + label + "-unavailable>";
  }
}
function supports(view, selector) {
  try { return String(view.respondsToSelector_(selector)); }
  catch (e) { return "<query-error>"; }
}
function inspectCandidate(container, wi, path) {
  const frame = read(container, "frame", "frame");
  let parent = null;
  try { parent = container.superview(); } catch (e) {}
  log("[GLOW-1.7] CONTAINER",
      "window=", wi, "path=", path,
      "class=", clsName(container), "frame=", frame,
      "parentClass=", parent ? clsName(parent) : "<none>");
  if (!parent) return;
  log("[GLOW-1.7] SELECTOR",
      "target=parent",
      "class=", clsName(parent),
      "insertSubview:belowSubview:=", supports(parent, "insertSubview:belowSubview:"),
      "insertSubview:atIndex:=", supports(parent, "insertSubview:atIndex:"),
      "sendSubviewToBack:=", supports(parent, "sendSubviewToBack:"));
  log("[GLOW-1.7] SELECTOR",
      "target=container",
      "class=", clsName(container),
      "insertSubview:belowSubview:=", supports(container, "insertSubview:belowSubview:"),
      "insertSubview:atIndex:=", supports(container, "insertSubview:atIndex:"),
      "sendSubviewToBack:=", supports(container, "sendSubviewToBack:"));
  try {
    const layer = parent.layer();
    let sublayerCount = "<unavailable>";
    try {
      const sublayers = layer.sublayers();
      sublayerCount = Array.isArray(sublayers) ? String(sublayers.length) : "<not-array>";
    } catch (e) {}
    log("[GLOW-1.7] PARENT-LAYER",
        "opaque=", read(layer, "isOpaque", "layer-opaque"),
        "backgroundColor=", read(layer, "backgroundColor", "background-color"),
        "compositingFilter=", read(layer, "compositingFilter", "compositing-filter"),
        "masksToBounds=", read(layer, "masksToBounds", "masks"),
        "sublayerCount=", sublayerCount);
  } catch (e) {
    log("[GLOW-1.7] PARENT-LAYER unavailable", String(e));
  }
}

try {
  const windows = views("SBSystemApertureWindow");
  let matches = 0;
  for (let wi = 0; wi < windows.length && wi < 4; wi++) {
    const a = windows[wi].subviews();
    if (!Array.isArray(a)) continue;
    for (let i = 0; i < a.length; i++) {
      const b = a[i].subviews();
      if (!Array.isArray(b)) continue;
      for (let j = 0; j < b.length; j++) {
        const c = b[j].subviews();
        if (!Array.isArray(c)) continue;
        for (let k = 0; k < c.length; k++) {
          const d = c[k].subviews();
          if (!Array.isArray(d)) continue;
          for (let n = 0; n < d.length; n++) {
            if (clsName(d[n]) !== "SBSystemApertureContainerView") continue;
            matches++;
            inspectCandidate(d[n], wi, "W" + wi + "." + i + "." + j + "." + k + "." + n);
          }
        }
      }
    }
  }
  log("[GLOW-1.7] END", "container matches=", matches);
} catch (e) {
  log("[GLOW-1.7] query failed:", String(e));
}
