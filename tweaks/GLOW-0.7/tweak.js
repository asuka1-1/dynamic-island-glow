// GLOW-0.7 — read-only runtime probe.
// This script intentionally performs no allocations, hooks, writes, animations,
// view attachment, view removal, or system-state changes.

log("[GLOW-0.7] START", "model=", device.model, "iOS=", device.system);

try {
  const screen = cls("UIScreen").mainScreen();
  log("[GLOW-0.7] screen.bounds=", screen.bounds());
} catch (e) {
  log("[GLOW-0.7] screen query failed:", String(e));
}

// Historical candidate name only; this is NOT assumed to exist on iOS 27.2.
// views() is a read-only query for currently visible instances of this class.
try {
  const candidates = views("SBSystemApertureWindow");
  log("[GLOW-0.7] historical candidate count=", candidates.length);
  for (let i = 0; i < candidates.length && i < 8; i++) {
    const candidate = candidates[i];
    try {
      log("[GLOW-0.7] candidate", i,
          "class=", candidate.class().description(),
          "frame=", candidate.frame(),
          "bounds=", candidate.bounds(),
          "hidden=", candidate.isHidden(),
          "alpha=", candidate.alpha());
    } catch (e) {
      log("[GLOW-0.7] candidate detail failed:", i, String(e));
    }
  }
} catch (e) {
  log("[GLOW-0.7] candidate query failed:", String(e));
}

log("[GLOW-0.7] END — read-only probe complete");
