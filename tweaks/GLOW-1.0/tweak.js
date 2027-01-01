// GLOW-1.0 — read-only layer metadata probe.
// Inspects only the layers of the two known container children and the content border.
// No allocation, hooks, writes, animation, attachment, removal, or respring.

log("[GLOW-1.0] START", "model=", device.model, "iOS=", device.system);

function safeRead(readFn, label) {
  try { return readFn(); }
  catch (e) { return "<" + label + "-unavailable>"; }
}

function inspectLayer(view, label) {
  try {
    const layer = view.layer();
    log("[GLOW-1.0] LAYER",
        "target=", label,
        "class=", layer.class().description(),
        "bounds=", safeRead(() => layer.bounds(), "bounds"),
        "position=", safeRead(() => layer.position(), "position"),
        "anchorPoint=", safeRead(() => layer.anchorPoint(), "anchorPoint"),
        "cornerRadius=", safeRead(() => layer.cornerRadius(), "cornerRadius"),
        "borderWidth=", safeRead(() => layer.borderWidth(), "borderWidth"),
        "opacity=", safeRead(() => layer.opacity(), "opacity"),
        "hidden=", safeRead(() => layer.isHidden(), "isHidden"),
        "masksToBounds=", safeRead(() => layer.masksToBounds(), "masksToBounds"),
        "shadowOpacity=", safeRead(() => layer.shadowOpacity(), "shadowOpacity"));
  } catch (e) {
    log("[GLOW-1.0] layer query failed", "target=", label, "error=", String(e));
  }
}

try {
  const windows = views("SBSystemApertureWindow");
  let found = 0;
  for (let wi = 0; wi < windows.length && wi < 4; wi++) {
    const w0 = windows[wi].subviews();
    if (!Array.isArray(w0)) continue;
    for (let a = 0; a < w0.length; a++) {
      const w1 = w0[a].subviews();
      if (!Array.isArray(w1)) continue;
      for (let b = 0; b < w1.length; b++) {
        const w2 = w1[b].subviews();
        if (!Array.isArray(w2)) continue;
        for (let c = 0; c < w2.length; c++) {
          const w3 = w2[c].subviews();
          if (!Array.isArray(w3)) continue;
          for (let d = 0; d < w3.length; d++) {
            const candidate = w3[d];
            let name = "";
            try { name = candidate.class().description(); } catch (e) {}
            if (name !== "SBSystemApertureContainerView") continue;
            found++;
            log("[GLOW-1.0] CONTAINER", "window=", wi, "path=", "W"+wi+"."+a+"."+b+"."+c+"."+d);
            const children = candidate.subviews();
            if (!Array.isArray(children)) {
              log("[GLOW-1.0] container children unavailable");
              continue;
            }
            if (children.length > 0) inspectLayer(children[0], "container.child0");
            if (children.length > 1) {
              inspectLayer(children[1], "container.child1");
              const inner = children[1].subviews();
              if (Array.isArray(inner)) {
                for (let j = 0; j < inner.length && j < 4; j++) {
                  let innerName = "";
                  try { innerName = inner[j].class().description(); } catch (e) {}
                  if (innerName === "_SBSystemApertureContentBorderView") {
                    inspectLayer(inner[j], "container.child1.contentBorder");
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  log("[GLOW-1.0] END", "container matches=", found);
} catch (e) {
  log("[GLOW-1.0] query failed:", String(e));
}
