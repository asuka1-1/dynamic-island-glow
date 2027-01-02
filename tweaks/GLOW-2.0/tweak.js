// GLOW-2.0 — read-only Core Animation capability probe.
// It checks class presence and selector/signature metadata only.
// NEVER allocates objects, invokes factories, changes properties, attaches layers, animates, or resprings.
log("[GLOW-2.0] START", "model=", device.model, "iOS=", device.system);

function classExists(name) {
  try { const c = cls(name); return !!c; } catch (e) { return false; }
}
function classSelector(className, selector) {
  try {
    const c = cls(className);
    if (!c) return false;
    return !!c.respondsToSelector_(selector);
  } catch (e) { return false; }
}
function instanceSelector(className, selector) {
  try {
    const c = cls(className);
    if (!c) return false;
    return !!c.instancesRespondToSelector_(selector);
  } catch (e) { return false; }
}
function signature(target, selector, label) {
  try {
    const s = target.methodSignatureForSelector_(selector);
    if (!s) { log("[GLOW-2.0] SIG", label, selector, "<nil>"); return; }
    const n = Number(s.numberOfArguments());
    const a = [];
    for (let i = 0; i < n && i < 8; i++) {
      try { a.push(String(s.getArgumentTypeAtIndex_(i))); }
      catch (e) { a.push("?"); }
    }
    let r = "?";
    try { r = String(s.methodReturnType()); } catch (e) {}
    log("[GLOW-2.0] SIG", label, selector, "argc=", n, "types=", a.join(","), "ret=", r);
  } catch (e) { log("[GLOW-2.0] SIG-ERROR", label, selector, String(e)); }
}
function reportClass(name) {
  log("[GLOW-2.0] CLASS", name, "exists=", classExists(name));
}
function reportInstanceSelectors(name, selectors) {
  for (let i = 0; i < selectors.length; i++) {
    log("[GLOW-2.0] INSTANCE-SEL", name, selectors[i], instanceSelector(name, selectors[i]));
  }
}
try {
  const classes = ["CALayer", "CAGradientLayer", "CAShapeLayer", "CABasicAnimation",
    "CAMediaTimingFunction", "UIBezierPath", "UIColor", "NSArray"];
  for (let i = 0; i < classes.length; i++) reportClass(classes[i]);

  const classMethods = [
    ["CAGradientLayer", "layer"],
    ["CAShapeLayer", "layer"],
    ["CABasicAnimation", "animationWithKeyPath:"],
    ["CAMediaTimingFunction", "functionWithName:"],
    ["UIBezierPath", "bezierPathWithRoundedRect:cornerRadius:"],
    ["UIColor", "colorWithRed:green:blue:alpha:"]
  ];
  for (let i = 0; i < classMethods.length; i++) {
    const c = classMethods[i][0], s = classMethods[i][1];
    const ok = classSelector(c, s);
    log("[GLOW-2.0] CLASS-SEL", c, s, ok);
    if (ok) signature(cls(c), s, c);
  }

  reportInstanceSelectors("CAGradientLayer", [
    "setType:", "setColors:", "setLocations:", "setStartPoint:", "setEndPoint:", "setMask:"
  ]);
  reportInstanceSelectors("CAShapeLayer", [
    "setPath:", "setFillRule:", "setFillColor:", "setStrokeColor:", "setLineWidth:", "setLineCap:"
  ]);
  reportInstanceSelectors("CALayer", [
    "addAnimation:forKey:", "removeAnimationForKey:", "setOpacity:", "setCornerRadius:",
    "setShadowColor:", "setShadowOpacity:", "setShadowRadius:", "setShadowOffset:"
  ]);
  reportInstanceSelectors("CABasicAnimation", [
    "setFromValue:", "setToValue:", "setDuration:", "setRepeatCount:",
    "setAutoreverses:", "setTimingFunction:", "setRemovedOnCompletion:"
  ]);
  reportInstanceSelectors("UIBezierPath", [
    "appendPath:", "bezierPathByReversingPath", "CGPath", "setLineWidth:"
  ]);
  reportInstanceSelectors("CAMediaTimingFunction", ["initWithName:"]);

  // Method descriptions are read-only; cap output to avoid flooding the device log.
  for (const name of ["CAGradientLayer", "CAShapeLayer", "CABasicAnimation", "UIBezierPath"]) {
    try {
      const c = cls(name);
      if (c) {
        const d = String(c._shortMethodDescription());
        log("[GLOW-2.0] METHODS", name, d.slice(0, 1800));
      }
    } catch (e) { log("[GLOW-2.0] METHODS-ERROR", name, String(e)); }
  }
  log("[GLOW-2.0] END read-only capability probe");
} catch (e) {
  log("[GLOW-2.0] FATAL", String(e));
}
