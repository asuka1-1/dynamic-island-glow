// GLOW-3.0 — first integrated visible rainbow edge-glow implementation.
// SAFETY: detached preflight must pass before the overlay is mounted.
// The overlay is non-interactive, inserted below the native aperture container,
// and removed when the tweak is switched off. A whenGone cleanup is registered first.

const TAG = 0x474c4f57;
const MARGIN = 10;
const STROKE = 2.2;
let enabled = true;
let overlay = null;
let parentView = null;
let containerView = null;
let glowLayer = null;
let gradientLayer = null;
let ringMask = null;
let glowTimer = null;

function cn(v) {
  try { return v.class().description(); } catch (e) { return "<unknown>"; }
}
function close(a, b) { return Math.abs(Number(a) - Number(b)) < 0.5; }
function frameOf(v) {
  const f = v.frame();
  if (!Array.isArray(f) || f.length !== 4) return null;
  const r = f.map(Number);
  return r.every(Number.isFinite) && r[2] > 20 && r[3] > 10 ? r : null;
}
function findMainContainer() {
  const wins = views("SBSystemApertureWindow");
  const found = [];
  function walk(v, depth) {
    if (!v || depth > 6 || found.length > 12) return;
    if (cn(v) === "SBSystemApertureContainerView") {
      const f = frameOf(v);
      const p = v.superview();
      if (f && f[2] > 100 && f[3] > 30 && p && cn(p) === "SBFTouchPassThroughView")
        found.push({ view: v, parent: p, frame: f });
      return;
    }
    let children;
    try { children = v.subviews(); } catch (e) { return; }
    if (!Array.isArray(children)) return;
    for (let i = 0; i < children.length && i < 80; i++) walk(children[i], depth + 1);
  }
  for (let i = 0; i < wins.length && i < 4; i++) walk(wins[i], 0);
  if (found.length !== 1) {
    log("[GLOW-3.0] STOP main-container matches=" + found.length + " expected=1");
    return null;
  }
  return found[0];
}
function makePath(width, height) {
  const P = cls("UIBezierPath");
  if (!P || !P.respondsToSelector_("bezierPathWithRoundedRect:cornerRadius:"))
    throw new Error("rounded-rect path factory unavailable");
  const x = MARGIN + STROKE / 2;
  const y = MARGIN + STROKE / 2;
  const w = width - STROKE;
  const h = height - STROKE;
  const radius = h / 2;
  const bezier = P.bezierPathWithRoundedRect_cornerRadius_([x, y, w, h], radius);
  if (!bezier) throw new Error("UIBezierPath factory returned nil");
  const path = bezier.CGPath();
  if (!path) throw new Error("CGPath pointer unavailable");
  return path;
}
function makeColors() {
  const U = cls("UIColor");
  if (!U) throw new Error("UIColor class unavailable");
  const colors = [
    U.colorWithRed_green_blue_alpha_(1, 0, 0, 1).CGColor(),
    U.colorWithRed_green_blue_alpha_(1, 0.85, 0, 1).CGColor(),
    U.colorWithRed_green_blue_alpha_(0, 1, 0.35, 1).CGColor(),
    U.colorWithRed_green_blue_alpha_(0, 0.45, 1, 1).CGColor()
  ];
  if (colors.some(c => !c)) throw new Error("one or more CGColor references are nil");
  return colors;
}
function makeAnimation(keyPath, from, to, duration, timing) {
  const A = cls("CABasicAnimation");
  if (!A) throw new Error("CABasicAnimation unavailable");
  const a = A.animationWithKeyPath_(keyPath);
  if (!a) throw new Error("animation factory returned nil");
  a.setFromValue_(from);
  a.setToValue_(to);
  a.setDuration_(duration);
  a.setRepeatCount_(1000000);
  a.setAutoreverses_(true);
  a.setRemovedOnCompletion_(false);
  a.setFillMode_("both");
  a.setTimingFunction_(timing);
  return a;
}
function buildDetached(width, height) {
  const G = cls("CAGradientLayer");
  const S = cls("CAShapeLayer");
  const T = cls("CAMediaTimingFunction");
  const V = cls("UIView");
  if (!G || !S || !T || !V) throw new Error("required UIKit/CoreAnimation class unavailable");

  const colors = makeColors();
  const gradient = G.layer();
  const mask = S.layer();
  const glow = S.layer();
  const timing = T.functionWithName_("easeInEaseOut");
  const clear = cls("UIColor").clearColor().CGColor();
  const white = cls("UIColor").whiteColor().CGColor();
  if (!gradient || !mask || !glow || !timing || !clear || !white)
    throw new Error("detached factory returned nil");

  const w = width + MARGIN * 2;
  const h = height + MARGIN * 2;
  const rect = [0, 0, w, h];
  const path = makePath(width, height);

  gradient.setFrame_(rect);
  gradient.setType_("conic");
  gradient.setStartPoint_([0.5, 0.5]);
  gradient.setEndPoint_([1, 0.5]);
  gradient.setColors_(colors);
  gradient.setLocations_([0, 0.25, 0.5, 0.75]);
  gradient.setOpacity_(0.9);

  mask.setFrame_(rect);
  mask.setPath_(path);
  mask.setFillColor_(clear);
  mask.setStrokeColor_(white);
  mask.setLineWidth_(STROKE);
  mask.setLineCap_("round");
  mask.setLineJoin_("round");
  gradient.setMask_(mask);

  glow.setFrame_(rect);
  glow.setPath_(path);
  glow.setFillColor_(clear);
  glow.setStrokeColor_(white);
  glow.setLineWidth_(4.5);
  glow.setLineCap_("round");
  glow.setLineJoin_("round");
  glow.setShadowColor_(white);
  glow.setShadowOpacity_(0.85);
  glow.setShadowRadius_(8);
  glow.setShadowOffset_([0, 0]);
  glow.setOpacity_(0.42);

  // Detached readback gate: any failure aborts before a view is inserted.
  const actualColors = gradient.colors();
  if (!Array.isArray(actualColors) || actualColors.length !== 4)
    throw new Error("CGColor array readback failed");
  for (let i = 0; i < actualColors.length; i++)
    if (!actualColors[i]) throw new Error("CGColor readback contains nil at " + i);
  if (String(gradient.type()) !== "conic") throw new Error("conic gradient readback mismatch");
  if (!gradient.mask() || cn(gradient.mask()) !== "CAShapeLayer")
    throw new Error("gradient mask readback mismatch");
  if (!mask.path()) throw new Error("shape path readback is nil");
  if (Math.abs(Number(mask.lineWidth()) - STROKE) > 0.01)
    throw new Error("shape lineWidth readback mismatch");

  const pulse = makeAnimation("opacity", 0.28, 0.95, 1.8, timing);
  const glowPulse = makeAnimation("opacity", 0.18, 0.62, 1.8, timing);

  const view = V.alloc().initWithFrame_([0, 0, w, h]);
  if (!view) throw new Error("overlay UIView allocation failed");
  view.setTag_(TAG);
  view.setOpaque_(false);
  view.setBackgroundColor_(cls("UIColor").clearColor());
  view.setUserInteractionEnabled_(false);
  view.setClipsToBounds_(false);
  view.setAccessibilityElementsHidden_(true);
  const layer = view.layer();
  layer.setMasksToBounds_(false);
  layer.setAllowsHitTesting_(false);
  layer.addSublayer_(glow);
  layer.addSublayer_(gradient);
  gradient.addAnimation_forKey_(pulse, "GLOW-3.0-pulse");
  glow.addAnimation_forKey_(glowPulse, "GLOW-3.0-halo");

  log("[GLOW-3.0] PREFLIGHT colors=4 mask=CAShapeLayer path=CGPath conic=true animation=ready");
  return { view, glow, gradient, mask, width, height };
}
function syncGeometry() {
  if (!enabled || !overlay || !containerView) return;
  const f = frameOf(containerView);
  if (!f) throw new Error("container frame became invalid");
  const w = f[2] + MARGIN * 2;
  const h = f[3] + MARGIN * 2;
  const current = frameOf(overlay);
  if (current && close(current[0], f[0] - MARGIN) &&
      close(current[1], f[1] - MARGIN) && close(current[2], w) && close(current[3], h))
    return;
  overlay.setFrame_([f[0] - MARGIN, f[1] - MARGIN, w, h]);
  const path = makePath(f[2], f[3]);
  ringMask.setFrame_([0, 0, w, h]);
  ringMask.setPath_(path);
  glowLayer.setFrame_([0, 0, w, h]);
  glowLayer.setPath_(path);
  gradientLayer.setFrame_([0, 0, w, h]);
  log("[GLOW-3.0] GEOMETRY updated width=" + f[2] + " height=" + f[3]);
}
function cleanup(reason) {
  if (glowTimer) { try { glowTimer(); } catch (e) {} glowTimer = null; }
  if (overlay) {
    try { overlay.removeFromSuperview(); } catch (e) {}
    log("[GLOW-3.0] CLEANUP removed reason=" + reason);
  }
  overlay = null;
  parentView = null;
  containerView = null;
  glowLayer = null;
  gradientLayer = null;
  ringMask = null;
}
function startEffect() {
  if (!enabled || overlay) return;
  try {
    const target = findMainContainer();
    if (!target) return;
    const f = target.frame;
    const detached = buildDetached(f[2], f[3]);

    const parent = target.parent;
    if (!parent.respondsToSelector_("insertSubview:belowSubview:"))
      throw new Error("safe sibling insertion selector unavailable");
    const stale = parent.subviews();
    if (Array.isArray(stale)) {
      for (let i = 0; i < stale.length; i++) {
        try {
          if (Number(stale[i].tag()) === TAG) stale[i].removeFromSuperview();
        } catch (e) {}
      }
    }

    detached.view.setFrame_([f[0] - MARGIN, f[1] - MARGIN,
      f[2] + MARGIN * 2, f[3] + MARGIN * 2]);
    // Publish cleanup references before insertion, so even a partially successful
    // insertion is removable from the catch path.
    overlay = detached.view;
    parentView = parent;
    containerView = target.view;
    glowLayer = detached.glow;
    gradientLayer = detached.gradient;
    ringMask = detached.mask;
    // Register process-exit cleanup before the first visible mutation.
    whenGone(detached.view, "removeFromSuperview", 0);
    parent.insertSubview_belowSubview_(detached.view, target.view);
    const actualParent = detached.view.superview();
    if (!actualParent || !actualParent.isEqual_(parent))
      throw new Error("overlay insertion did not report the expected parent");
    glowTimer = every(1.0, () => {
      try { syncGeometry(); } catch (e) {
        log("[GLOW-3.0] GEOMETRY-ERROR", String(e));
        cleanup("geometry-error");
      }
    });
    log("[GLOW-3.0] VISIBLE attached=below-native-container interactive=false cycle=3.6s");
  } catch (e) {
    log("[GLOW-3.0] ABORT", String(e));
    cleanup("preflight-or-mount-error");
  }
}

log("[GLOW-3.0] START model=" + device.model + " iOS=" + device.system);
onSwitch(on => {
  enabled = !!on;
  if (enabled) startEffect();
  else cleanup("switch-off");
});
startEffect();
