# GLOW-3.2 Core Animation Read-Only Audit

Date: 2027-01-02
Branch: `glow-3.2-dev`
Scope: source-level audit only; no device operation and no production changes.

## Decision

The JinSB JavaScript bridge has the type-conversion machinery needed to attempt a bounded, read-only Core Animation observation. This is a capability finding, not proof that the Dynamic Island candidate exposes useful presentation-layer values on iOS 27.2.

Do not add a method hook for this experiment. Do not use the native global hook gate as cleanup. Do not mutate any UIKit view or CALayer.

## Source findings

Reviewed the public JinSB implementation in `34306/jinsb`, especially `jinsb/Script.m` and `jinsb/Bridge.m`.

1. **Object-valued getters:** `Script.m` converts Objective-C object returns through `obj_to_js`. Objects that are not copied scalar/container values are wrapped as bridge objects. Thus an object getter such as `layer` or `presentationLayer` can, in principle, return a proxy that scripts can query further.
2. **Struct-valued getters:** `Script.m` converts Objective-C struct returns through `to_js`, flattening fields into a JavaScript array. The script API documentation explicitly describes a CGRect as `[x, y, width, height]`.
3. **Struct ABI support:** `Bridge.m` classifies structs up to 16 bytes into register return slots, and larger structs via an indirect return path. CGRect is 16 bytes on arm64; CGPoint and CGSize are also small structs. The generic conversion code supports the field-flattening path. This is source evidence, not a device ABI test for each UIKit/Core Animation selector.
4. **Arrays:** Foundation arrays are copied recursively to JavaScript values. `animationKeys` should therefore be usable if the target layer returns an ordinary NSArray of strings.
5. **Selector invocation:** Script calls resolve the actual Objective-C method signature and validate argument count/types before invoking. No-argument getters such as `presentationLayer`, `bounds`, `position`, and `animationKeys` fit this call path. Argument-taking methods must be checked for exact selector spelling and accepted argument types.
6. **Failure handling:** a missing method or conversion/invocation failure can raise a script-side exception. Every experimental call must be isolated with a safe wrapper and treated as unavailable on failure.

## What remains unproven on device

- Whether the selected Dynamic Island view's `layer` returns a usable CALayer proxy in this SpringBoard context.
- Whether `presentationLayer` is non-null during the relevant transitions. It may be absent when no presentation animation is active; nil is a valid result, not a reason to fall back to stale geometry.
- Whether presentation-layer `bounds` and `position` change smoothly enough to follow the visible edge during the system's animation.
- Whether `animationKeys` is populated for the system's transition, and whether any returned animation object provides useful timing metadata.
- Whether layer-space conversion is more reliable than the already-observed UIView `convertRect:toView:` result for the sibling overlay coordinate space.

## Batched, bounded experiment design

If a device probe is approved later, keep it diagnostic-only:

- Reuse the GLOW-3.1 discovery path and inspect only the already identified border/capsule candidate(s), not a fresh unbounded SpringBoard scan.
- Run for at most 12 seconds, at 500 ms intervals, with a hard cap of 24 samples.
- Per sample, make a small fixed set of reads: candidate class/path; model-layer bounds and position; presentation-layer presence; if present, presentation bounds and position; animation-key count/names (names only, no recursive object dumps); and the existing UIView parent-coordinate rect.
- Do not enumerate arbitrary layer subtrees, recursively inspect animations, or read every property on every layer.
- Log only when values change, plus a compact periodic heartbeat.
- Treat nil presentation layer or empty animation keys as normal observations. Never substitute `frame` and never infer a capsule from an expanded rectangular container.
- Keep all calls read-only. No add/remove animation, no layer property setters, no view insertion, no hooks, no global gate calls.
- Stop the timer on timeout and on any repeated bridge exception. The diagnostic must not attempt to alter SpringBoard state to clean up.

## Engineering consequence

The likely production direction remains event-/animation-aligned geometry rather than a one-second polling loop, but the current bridge does not provide a safe targeted hook-removal mechanism. Until the presentation-layer experiment proves useful and a safe update mechanism is identified, do not implement a permanent high-frequency polling loop or install a layout hook.

GLOW-3.0 remains untouched. GLOW-3.1 remains a completed read-only survey. This audit adds no installable package and requests no device action.
