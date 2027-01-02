# GLOW-3.3 Coordinate-Space Read-only Probe

Date: 2027-01-02  
Branch: `glow-3.3-coordinates-dev`  
Scope: bounded device diagnostic; no visual or system changes.

## Purpose

GLOW-3.2 confirmed that the candidate view's presentation-layer bounds can differ from model-layer bounds during Dynamic Island resizing. However, presentation-layer conversion to a separately fetched parent presentation layer produced intermittent negative coordinates. GLOW-3.3 compares several destination coordinate spaces at the same sample.

## Reads

- Candidate view bounds and model/presentation layer bounds and positions.
- Candidate parent model layer and presentation layer.
- The candidate presentation layer's own `superlayer`.
- Window model and presentation layers.
- Read-only conversions to UIView parent, actual presentation superlayer, separately fetched parent presentation layer, parent model layer, window model layer, and window presentation layer.

## Safety

- 12-second maximum, 250 ms interval, bounded search (320 nodes, depth 8, four windows).
- No method hooks, no overlay, no view/layer setters, no animations added or removed, no global hook-gate calls.
- Every selector call is guarded. Missing values are logged as null.
- Diagnostic only; no coordinate result is suitable for production until the device log demonstrates stable mapping.

## Interpretation

Compare `presentationToActualSuperlayer`, `presentationToParentPresentation`, `presentationToParentModel`, `presentationToWindowModel`, and `presentationToWindowPresentation` while the island changes size. A stable, geometrically consistent mapping is required before implementation.
