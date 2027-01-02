# GLOW-2.0 — Visual Overlay Implementation Plan

Status: design only; not an installable tweak.  
Target currently observed: iPhone18,3 / iOS 27.2.  
Evidence baseline: GLOW-1.9 successfully inserted and immediately removed one transparent 1×1 UIView below the unique `SBSystemApertureContainerView`, with no user-observed flicker, touch anomaly, or SpringBoard restart.

## 1. Product behavior

- Preserve Apple's native black Dynamic Island capsule and all native content/animations.
- Render a thin rainbow edge with a restrained outward halo.
- Breathe continuously over approximately 4 seconds: brighten over 1.8 s, soften over 2.2 s.
- Never intercept touches; do not change the native container, its content, or its border view.
- Keep the glow behind the native container so native content remains visually dominant.

## 2. Host placement

Use only the parent already observed on-device:
- Exactly one `SBSystemApertureContainerView` must be found.
- Its parent must be `SBFTouchPassThroughView`.
- Insert the new transparent overlay as a sibling immediately below the native container, using the already device-verified `insertSubview:belowSubview:` selector.
- Compute overlay frame from the live container frame in parent coordinates. Do not hard-code screen coordinates or capsule dimensions.
- Give the overlay a small outward margin (initial design target 8 pt); keep its center aligned with the native container.
- Abort on zero or multiple matches, unexpected classes, invalid geometry, or unavailable selectors. Never fall back to adding the view elsewhere.

GLOW-1.9 proves the insertion/removal path for a tiny UIView only. It does not prove that a larger transparent view composites correctly or that a persistent overlay is safe.

## 3. Visual layer construction (proposed, not yet bridge-verified)

Inside the transparent overlay:
1. A conic rainbow gradient layer, centered on the capsule, with a restrained continuous hue progression.
2. A capsule-ring mask made from an outer rounded-rectangle path with an inner rounded-rectangle cutout (even-odd fill), leaving the native black center untouched.
3. A second, wider and lower-opacity ring pass to create a soft outward halo. Prefer a small number of restrained passes over real-time blur.
4. Keep every layer clipped to the overlay's own bounds; do not set clipping or opacity on any Apple-owned view/layer.

Proposed geometry is derived from the live container bounds and corner radius. The exact radius and ring widths must be calculated from the live bounds; no assumptions about fixed iPhone dimensions.

## 4. Animation

Proposed single opacity animation on the glow layers:
- cycle: 4.0 seconds;
- key points: 0.0 s = 0.35 opacity, 1.8 s = 1.0, 4.0 s = 0.35;
- repeat indefinitely while the overlay is active;
- no frame-by-frame JavaScript timer and no layout mutation during animation.

The animation must be attached only to the overlay's own layers. It must stop before removal.

## 5. Lifecycle and fail-closed rules

The GLOW-1.9 log proves that `whenGone` registration was invoked, not that SpringBoard's process-exit watcher is functioning on this exact runtime. The observed `dead-man switch armed` line is not proof of a successful `DISPATCH_PROC_EXIT` source.

Therefore the first visual build must be treated as a short, explicitly authorized trial, not a persistent production release:
- Register `whenGone(overlay, "removeFromSuperview", 0)` before insertion.
- Maintain a single-instance marker and refuse duplicate mounts.
- Provide a manual stop path that removes only the overlay created by this tweak.
- On any initialization, layer creation, animation, or insertion error: stop and remove the partially created overlay where possible; never retry on a different system view.
- Do not kill SpringBoard, force-quit system processes, or respring as a cleanup strategy.
- Do not claim crash/exit cleanup is guaranteed until independently evidenced.

If the cleanup mechanism cannot be established or safely bounded, do not leave a persistent overlay installed.

## 6. Required capability checks before visual mount

The next source package must check, without changing the device:
- availability of the required classes/selectors for gradient, shape mask, path, and animation construction;
- exact method signatures and argument encodings for every bridged method that will be invoked;
- whether the bridge can safely pass the required colors, CGPath/CGColor references, arrays, and animation values;
- whether the chosen gradient type and mask APIs exist on the running iOS version.

Do not infer these capabilities from UIKit availability alone. The Jinsb bridge's exact argument count and struct marshalling rules still apply.

## 7. Release gates

| Gate | Evidence required | Status |
|---|---|---|
| Locate unique host | GLOW-1.7 through GLOW-1.9 device logs | Passed |
| Insert/remove transparent UIView | GLOW-1.9 attached=true and detached=true | Passed |
| No immediate visible/touch side effect | User observation after GLOW-1.9 | Passed |
| Verify process-exit cleanup | Actual watcher evidence or safe lifecycle test | Not verified |
| Verify layer/gradient/mask bridge support | Read-only capability probe | Not verified |
| Verify larger overlay compositing | Explicitly authorized short visual trial | Not verified |
| Verify rainbow breathing effect | On-device visual trial | Not verified |
| Production/persistent enablement | All above gates and reliable stop/cleanup | Blocked |

## 8. Immediate next implementation step

Prepare a read-only GLOW-2.0 capability probe for the exact proposed Core Animation classes and selectors. It must not allocate views/layers, invoke animation, attach anything, change properties, or respring. Only after its results are reviewed should a separate visual-trial package be prepared.

This document is a design contract, not evidence that the visual implementation has been built or tested.
