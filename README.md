# Dynamic Island Glow

A research and development project for a subtle, non-interactive glow around the iPhone Dynamic Island.

## Visual target

- Preserve the native black Dynamic Island capsule and all system content.
- Add a thin rainbow-gradient edge glow with a soft outward halo.
- Animate the glow with a slow breathing cycle (approximately 4 seconds).
- Never intercept touches or alter Dynamic Island interactions.

## Device target

Initial target: iPhone18,3 running iOS 27.2. Device geometry and runtime view hierarchy must be measured on-device; older iOS class names and fixed coordinates are not treated as current evidence.

## Technical direction

The current research points toward a transparent overlay attached to a verified SystemAperture view. A gradient layer and shape mask are preferred; the halo should be pre-rendered or otherwise avoid continuous expensive blur.

No private class name, hierarchy index, frame, or selector is assumed valid until verified on the target OS.

## Safety gates

Development is staged:

1. Read-only runtime discovery.
2. Allocate/init-only capability checks without attaching anything.
3. A detached transparent view test.
4. Only after explicit approval: a brief, reversible mount test.

The project must not:
- modify the native black capsule or its content;
- intercept touches;
- hook system methods as part of the initial prototype;
- trigger a respring or terminate SpringBoard as a cleanup strategy;
- mount a view before a reliable process-lifetime cleanup path has been demonstrated.

A stage being prepared or reviewed does not authorize running it on a device.

## Current status

Repository initialized. Runtime discovery and lifecycle safety remain unverified on the target device. No device-side installation or execution is claimed.

## Repository scope

This repository is independent of SnowTweak. Experimental code and packaging will be added only after the relevant interfaces and safety conditions are verified.
