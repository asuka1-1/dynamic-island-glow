# GLOW-3.1 bounded geometry survey

Script: `tweaks/GLOW-3.1-SURVEY/tweak.js`

## Purpose

Collect one compact set of observations while the Dynamic Island moves through compact, expanded, and dragged states. This is a single bounded survey, not a production effect.

## Safety properties

- Does not create, insert, move, or remove any UIView.
- Does not modify any CALayer property.
- Does not install an Objective-C method hook.
- Never reads `frame`; it reads candidate `bounds` and attempts `convertRect:toView:` into the aperture parent's coordinate space.
- Samples every 250 ms for at most 24 seconds, then cancels its timer.
- Walk is bounded to 320 nodes and depth 8.
- Logs only candidate descendants (class names containing Border/Shape/Capsule/Aperture, or capsule-sized views with a nontrivial layer corner radius), and emits a candidate again only when its recorded geometry/visibility changes.

## What the output tells us

For each candidate, the log includes:
- stable tree path for this sample,
- view and layer class names,
- hidden state and alpha,
- local bounds,
- layer corner radius,
- converted rectangle in the known sibling overlay parent's coordinate space, or null if conversion is unavailable.

This should reveal whether the previously observed `ContentBorderView` is actually visible and whether its converted outline tracks the compact, expanded, and dragged aperture.

## Important limitation

This is a sampled observation, not proof of frame-perfect synchronization. It is deliberately not a layout hook: the hook callback is bridged through JavaScript and the public hook helper does not return an unhook/cancel token. Installing a persistent hook just for diagnosis would leave unnecessary callback overhead. The survey therefore uses one self-cancelling timer window. Once the true border target is identified, GLOW-3.1 can use a narrowly scoped hook only if its performance and lifecycle can be made safe; otherwise a native-side synchronization mechanism is required.

## Not yet ready for device installation

This file is on the `glow-3.1-dev` branch only. It is not in the production source index, no package was published, and it has not been executed on the phone. Before any device test, the script must pass static review and be wrapped as a separate diagnostic package. GLOW-3.0 remains unchanged.
