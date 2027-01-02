# GLOW-3.2 Probe Draft Review

The source draft at `tweaks/GLOW-3.2-CA-READONLY/tweak.js` is deliberately not indexed as an installable package.

## Scope and limits

- Exact class match: `_SBSystemApertureContentBorderView`.
- Search bounded to at most 4 `SBSystemApertureWindow` roots, 320 visited nodes, depth 8, and at most 80 children per node.
- Maximum runtime 12 seconds; timer interval 500 ms.
- Reads view bounds and parent-space rect, model-layer bounds/position/animation key names, presentation-layer availability/bounds/position/key names, and model/presentation layer coordinate conversions when both layers are available.
- No `frame` reads, no setters, no animations added/removed, no view/layer insertion, no hooks, and no global gate operations.
- Repeated bridge exceptions stop the diagnostic after three consecutive failures.
- Nil presentation layer, missing selectors, absent animations, and ambiguous/missing target are recorded as unavailable states; they are not replaced with guessed geometry.

## Review notes

The script uses the same `respondsToSelector:` plus guarded invocation pattern already used in GLOW-3.1. Selector names with colons are passed explicitly; the bridge maps them to underscore-form JavaScript calls. Struct arguments/returns rely on JinSB's generic struct conversion path, which has source-level support for 16-byte CGRect and 8-byte CGPoint on arm64.

The candidate is rediscovered on each sample rather than retaining a potentially stale view proxy. This costs a bounded tree walk, but avoids silently sampling a detached/replaced view during the short diagnostic.

## Not yet established

- JavaScript syntax parsing passed with the repository source fetched back from GitHub.
- A Development-section package and matching repository index entry have been created; the indexed SHA-256 was independently recomputed and matched the package bytes.
- No device execution has been performed. The package is prepared but has not been installed or authorized for installation.
- The probe cannot by itself prove that presentation-layer geometry matches the physical Dynamic Island edge; it only collects comparable coordinate-space observations.

## Gate before packaging

Before device use, review the short log output and confirm the candidate class/path against the original GLOW-3.1 log. The package is now indexed on the development branch. Device installation and execution remain a separate, explicitly authorized step.
