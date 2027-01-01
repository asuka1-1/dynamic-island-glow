# GLOW-1.3 — Implementation Design (Not Deployed)

Status: design only. No device-side object creation, view/layer mutation, animation, hook, attachment, or respring has been performed.

## Goal

A rainbow edge glow around the Dynamic Island, with the original black capsule and all native content preserved. The intended breathing cycle is approximately 4 seconds (about 1.8 s brightening and 2.2 s dimming). The glow should spread outward, remain behind the native capsule, and never intercept touch input.

## Evidence from GLOW-1.2 (iPhone18,3 / iOS 27.2)

The main `SBSystemApertureContainerView` was observed under a full-screen `SBFTouchPassThroughView` ancestor. The main container's observed frame in this run was approximately `[65.33, 14, 253.33, 36.67]`. A second, small `SBSystemApertureContainerView` was also found at approximately `[325.67, 26.33, 12.33, 12.33]`.

The direct parent reported `clipsToBounds=false` and is full-screen. It also reported `isUserInteractionEnabled=true`. Its role is a system touch-pass-through view. These facts establish available geometry, but do **not** establish that adding a sibling view is safe or that the glow will composite correctly.

The same probe emitted duplicate START/scan output and found two container matches. The implementation must therefore identify the main container by validated geometry/state, not simply select the first match or assume there is exactly one.

## Proposed visual composition (concept only)

- Keep every Apple-owned view and layer unchanged.
- Use a separately owned, transparent, non-interactive glow surface.
- Draw a rounded-rectangle rainbow ring whose center remains transparent.
- Use a pre-rendered or otherwise bounded blur treatment for the outward halo; avoid per-frame live blur.
- Animate only glow opacity/intensity, with a roughly 4-second cycle.
- Derive capsule geometry from the current container bounds on each relevant layout/state change; do not hard-code the observed 253.33 x 36.67 dimensions.
- Keep the glow behind the native capsule so the native black fill and content remain visually dominant.

## Critical unresolved integration questions

1. **Sibling insertion order:** GLOW-1.2 only read view metadata. It did not prove a safe selector/API for inserting a sibling below the native container. A plain `addSubview_` may place the glow above native content and is not acceptable.
2. **Coordinate conversion:** the container's frame is relative to its superview. A production implementation must use a verified conversion path and account for expanded/compact/minimal states, rotation, and layout changes.
3. **Compositing:** `clipsToBounds=false` on the direct parent is encouraging but does not prove that the glow will appear in the correct visual plane or survive portal/material compositing.
4. **Touch behavior:** the parent itself is interactive. The new surface must be independently non-interactive, and touch pass-through must be verified on-device.
5. **Lifecycle:** Jinsb's `whenGone` sends its selector immediately and also records it for a later process-exit message. Therefore cleanup must be registered while the new object is still unattached. The process-exit cleanup path is not yet proven end-to-end on this device.
6. **Duplicate runs:** the GLOW-1.2 log contains repeated scans. The future implementation must be idempotent and must not create duplicate glow objects.

## Required gates before any device mutation

- Gate A: verify the exact selector/API for inserting a sibling below the main container, including its argument signature, from the actual Jinsb bridge implementation or a harmless controlled test. Do not substitute `addSubview_`.
- Gate B: prove the main-container selection rule handles both observed container matches and changing aperture states.
- Gate C: prove the cleanup registration behavior and process-exit delivery sufficiently to avoid orphaned views.
- Gate D: prepare a rollback path that does not require killing SpringBoard or respringing.
- Gate E: obtain explicit user authorization for the specific first attachment test.

Until all gates pass, do not call `alloc`, `initWithFrame_`, `addSubview_`, `insertSubview:belowSubview:`, create a CALayer, mutate an existing view/layer, or start an animation on the device.

## First implementation test, if authorized later

The first attachment test must be a single tiny, transparent, non-interactive object, placed only after all gates pass, with cleanup pre-registered before attachment. It must not draw color, animate, modify any Apple-owned layer, or cover the capsule. Its purpose is only to validate insertion order, visibility/compositing, touch pass-through, and cleanup. The rainbow renderer is a separate later stage.

## Current decision

The direct parent is a **candidate for further investigation**, not an approved host. GLOW-1.2 does not authorize any mutation. The next work is source-level verification of the bridge's available sibling insertion selectors and argument marshalling, followed by a design review. No new device script should be run until that review is complete.
