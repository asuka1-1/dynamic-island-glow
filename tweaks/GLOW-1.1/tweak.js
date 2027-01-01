// GLOW-1.1 — read-only compositing metadata probe.
// Reads existing view/layer properties only. No allocation, hooks, writes,
// animation, attachment, removal, or respring.

log("[GLOW-1.1] START", "model=", device.model, "iOS=", device.system);

function readValue(obj, selector, label) {
  try {
    const value = obj[selector]();
    return value === null ? "null" : String(value);
  } catch (e) {
    return "<" + label + "-unavailable>";
  }
}

function inspectView(view, label) {
  log("[GLOW-1.1] VIEW",
      "target=", label,
      "class=", readValue(view, "class", "class"),
      "hidden=", readValue(view, "isHidden", "hidden"),
      "alpha=", readValue(view, "alpha", "alpha"),
      "opaque=", readValue(view, "isOpaque", "opaque"),
      "clipsToBounds=", readValue(view, "clipsToBounds", "clipsToBounds"),
      "interaction=", readValue(view, "isUserInteractionEnabled", "interaction"),
      "backgroundColor=", readValue(view, "backgroundColor", "backgroundColor"));
  try {
    const layer = view.layer();
    let sublayers = "<unavailable>";
    try {
      const arr = layer.sublayers();
      sublayers = Array.isArray(arr) ? String(arr.length) : "<not-array>";
    } catch (e) {}
    log("[GLOW-1.1] COMPOSITE",
        "target=", label,
        "layerClass=", layer.class().description(),
        "zPosition=", readValue(layer, "zPosition", "zPosition"),
        "backgroundColor=", readValue(layer, "backgroundColor", "layerBackground"),
        "name=", readValue(layer, "name", "name"),
        "sublayers=", sublayers,
        "shadowRadius=", readValue(layer, "shadowRadius", "shadowRadius"),
        "shadowColor=", readValue(layer, "shadowColor", "shadowColor"));
  } catch (e) {
    log("[GLOW-1.1] layer inspection failed", "target=", label, String(e));
  }
}

try {
  const windows = views("SBSystemApertureWindow");
  let found = 0;
  for (let wi = 0; wi < windows.length && wi < 4; wi++) {
    const a0 = windows[wi].subviews();
    if (!Array.isArray(a0)) continue;
    for (let a = 0; a < a0.length; a++) {
      const a1 = a0[a].subviews();
      if (!Array.isArray(a1)) continue;
      for (let b = 0; b < a1.length; b++) {
        const a2 = a1[b].subviews();
        if (!Array.isArray(a2)) continue;
        for (let c = 0; c < a2.length; c++) {
          const a3 = a2[c].subviews();
          if (!Array.isArray(a3)) continue;
          for (let d = 0; d < a3.length; d++) {
            let className = "";
            try { className = a3[d].class().description(); } catch (e) {}
            if (className !== "SBSystemApertureContainerView") continue;
            found++;
            log("[GLOW-1.1] CONTAINER", "window=", wi);
            const children = a3[d].subviews();
            if (!Array.isArray(children)) continue;
            if (children.length > 0) inspectView(children[0], "container.child0");
            if (children.length > 1) {
              inspectView(children[1], "container.child1");
              const inner = children[1].subviews();
              if (Array.isArray(inner)) {
                for (let j = 0; j < inner.length && j < 4; j++) {
                  let innerName = "";
                  try { innerName = inner[j].class().description(); } catch (e) {}
                  if (innerName === "_SBSystemApertureContentBorderView") {
                    inspectView(inner[j], "container.child1.contentBorder");
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  log("[GLOW-1.1] END", "container matches=", found);
} catch (e) {
  log("[GLOW-1.1] query failed:", String(e));
}
