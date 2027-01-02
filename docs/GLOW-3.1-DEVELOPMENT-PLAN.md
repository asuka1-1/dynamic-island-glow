# GLOW-3.1 development plan

Status: development branch only; not installable and not published in repo.json.

## Confirmed root causes in GLOW-3.0

1. `syncGeometry()` polls once per second, so it cannot track interactive Dynamic Island motion.
2. It reads `containerView.frame()` and treats the entire `SBSystemApertureContainerView` as a capsule. Device logs show this container becomes approximately 239 x 339 pt when expanded.
3. It places the stroke centerline inside the target by 1.1 pt (`MARGIN + STROKE / 2`), contrary to the desired edge-aligned, outward halo.
4. The overlay is a sibling below the native container. This means the native container can visually cover parts of the ring, creating an inset/seam appearance.
5. During transformed motion, UIKit documents `frame` as undefined when `transform` is non-identity. Geometry must use bounds plus coordinate conversion, not frame.

## Verified Jinsb 2.3.2 hook API

Source inspected in `34306/jinsb`:
- `jinsb/Script.m` documents `hook("Class", "selector", (self, orig, ...args) => { orig(); ... })`.
- `__hook` resolves the SpringBoard class and selector, installs `rl_hook_generic`, and returns success/failure.
- Hook callback receives the original-call closure as its second argument. For void methods, it must call `orig()` exactly once to preserve native behavior.
- Hook code is bridged into SpringBoard's method path. This is not a harmless timer; callback work must remain tiny, avoid recursion, avoid repeated expensive hierarchy walks, and must not throw.
- The hook source warns that only the SpringBoard main thread is handled as a hook thread; calls from other threads may take the original implementation path. Do not assume every layout call is observed.

Likely first candidate for a bounded hook is `SBSystemApertureContainerView.layoutSubviews`, but its suitability and callback behavior must be validated before shipping. Do not hook broad UIView methods.

## Geometry requirements

- Do not use `SBSystemApertureContainerView.frame` as the visible outline.
- Identify the actual visible border/shape view from the known subtree, with strict uniqueness and visibility checks. The previously observed `ContentBorderView` candidate must be revalidated in the current expanded and compact states.
- Read the selected view's `bounds`, then convert that rectangle into the overlay parent's coordinate space using UIKit's `convertRect:toView:` equivalent. Never infer parent coordinates by mixing a descendant's frame with a sibling overlay.
- If the target has a non-identity transform, never read its frame. Use bounds and coordinate conversion.
- Prefer following the native border's own shape/path if accessible and stable. A rounded rectangle derived from the entire container is only a fallback for the compact state, not expanded/dragged states.
- Place the visible stroke on the actual outside edge; keep the glow halo outward. Avoid an inward inset that exposes a black seam.
- Do not move the overlay above native interactive content until z-order and touch behavior are proven.

## Implementation gates before a GLOW-3.1 package

1. Add a read-only geometry diagnostic on a development branch: enumerate the candidate border descendants, class, hidden/alpha, bounds, transform metadata if readable, and converted rect in the overlay parent's coordinate system for compact, expanded, and drag states.
2. Verify the exact target view is unique and tracks the visible hardware edge in all states.
3. Add a narrowly scoped layout hook only after target selection is stable. Hook callback should call `orig()` first and schedule/coalesce a minimal geometry sync; no full recursive tree walk per layout call.
4. Geometry sync must use bounds + coordinate conversion and update a prebuilt path/layers without recreating Core Animation objects each callback.
5. Add strict guards for invalid/implausible geometry and preserve the last valid geometry rather than drawing a giant rectangle.
6. Keep GLOW-3.0 unchanged. Do not add GLOW-3.1 to `repo.json` or package index until source review and device validation.
7. Any hook installation on SpringBoard is a higher-risk change. Do not ask the user to install/run it without a separate explicit authorization after code review.

## Current result

- No device code changed.
- No GLOW-3.1 package created or published.
- Branch `glow-3.1-dev` contains this implementation plan only.
