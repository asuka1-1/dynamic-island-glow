// GLOW-1.2 — bounded read-only parent/sibling context probe.
// Reads existing UIKit view metadata only. No allocation, mutation, hooks,
// animation, attachment, removal, or respring.

log("[GLOW-1.2] START", "model=", device.model, "iOS=", device.system);

function safe(obj, selector, label) {
  try {
    const value = obj[selector]();
    return value === null ? "null" : String(value);
  } catch (e) {
    return "<" + label + "-unavailable>";
  }
}

function className(view) {
  try { return view.class().description(); }
  catch (e) { return "<class-unavailable>"; }
}

function inspect(view, label) {
  log("[GLOW-1.2] VIEW",
      "target=", label,
      "class=", className(view),
      "frame=", safe(view, "frame", "frame"),
      "hidden=", safe(view, "isHidden", "hidden"),
      "alpha=", safe(view, "alpha", "alpha"),
      "opaque=", safe(view, "isOpaque", "opaque"),
      "clips=", safe(view, "clipsToBounds", "clips"),
      "interaction=", safe(view, "isUserInteractionEnabled", "interaction"));
  try {
    const layer = view.layer();
    log("[GLOW-1.2] LAYER",
        "target=", label,
        "z=", safe(layer, "zPosition", "z"),
        "masks=", safe(layer, "masksToBounds", "masks"),
        "sublayers=", safe(layer, "sublayers", "sublayers"));
  } catch (e) {
    log("[GLOW-1.2] LAYER unavailable", label, String(e));
  }
}

try {
  const windows = views("SBSystemApertureWindow");
  let matches = 0;
  for (let wi = 0; wi < windows.length && wi < 4; wi++) {
    const w0 = windows[wi].subviews();
    if (!Array.isArray(w0)) continue;
    for (let i = 0; i < w0.length; i++) {
      const w1 = w0[i].subviews();
      if (!Array.isArray(w1)) continue;
      for (let j = 0; j < w1.length; j++) {
        const w2 = w1[j].subviews();
        if (!Array.isArray(w2)) continue;
        for (let k = 0; k < w2.length; k++) {
          const w3 = w2[k].subviews();
          if (!Array.isArray(w3)) continue;
          for (let n = 0; n < w3.length; n++) {
            if (className(w3[n]) !== "SBSystemApertureContainerView") continue;
            matches++;
            const container = w3[n];
            log("[GLOW-1.2] MATCH", "window=", wi, "path=", "W" + wi + "." + i + "." + j + "." + k + "." + n);
            let node = container;
            for (let depth = 0; depth < 4; depth++) {
              let parent = null;
              try { parent = node.superview(); } catch (e) {}
              if (!parent) {
                log("[GLOW-1.2] PARENT", "depth=", depth, "none");
                break;
              }
              inspect(parent, "ancestor." + depth);
              let siblings = null;
              try { siblings = parent.subviews(); } catch (e) {}
              if (Array.isArray(siblings)) {
                log("[GLOW-1.2] SIBLINGS", "ancestor=", depth, "count=", siblings.length, "reported=", Math.min(siblings.length, 16));
                for (let s = 0; s < siblings.length && s < 16; s++) {
                  inspect(siblings[s], "ancestor." + depth + ".sibling." + s);
                }
              } else {
                log("[GLOW-1.2] SIBLINGS unavailable", "ancestor=", depth);
              }
              node = parent;
            }
          }
        }
      }
    }
  }
  log("[GLOW-1.2] END", "container matches=", matches);
} catch (e) {
  log("[GLOW-1.2] query failed:", String(e));
}
