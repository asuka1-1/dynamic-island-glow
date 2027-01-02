# GLOW-3.1 bridge and geometry verification

This note supplements GLOW-3.1-DEVELOPMENT-PLAN.md. Source review only; no device execution.

## Additional bridge fact confirmed

Jinsb `Script.m` converts Objective-C struct values to JavaScript arrays:
- `to_js()` handles Objective-C encodings beginning with `{` by flattening fields into a JS array.
- `from_js()` similarly converts a JS array back into a struct.
- `js_send()` invokes selectors through `NSInvocation`, so a CGRect-returning selector can be represented as a four-number array if its runtime encoding is supported by the bridge's struct flattener.
- `Bridge.m` classifies small structs up to 16 bytes as register-return values and larger structs as indirect values; CGRect on arm64 is a 16-byte struct.

Therefore `convertRect:toView:` is bridge-plausible and has the correct coordinate semantics. It still must be checked at runtime on the target class before being relied on. The exact JS call form is:
`target.convertRect_toView_(target.bounds(), overlayParent)`
and its result should be validated as four finite numbers. If the selector is absent or conversion fails, abort geometry update; never fall back to `frame`.

## Hook semantics confirmed

Jinsb `Script.m` documents the JS hook callback as `(self, orig, ...args)`. Its hook adapter passes the original-call closure as argument 2. For `layoutSubviews` (void, no explicit arguments), call `orig()` exactly once. A candidate hook should be narrowly scoped to `SBSystemApertureContainerView`, not UIView globally.

Important caveat: Jinsb's hook implementation routes callbacks through its hook machinery and notes main-thread constraints. Do not assume a hook callback is a free native display-link callback or that every possible thread invocation is observed. Keep it minimal and coalesce any geometry work.

## Next implementation decision

Build one development-only GLOW-3.1 candidate-identification script that:
1. Finds the unique aperture container in the known aperture window.
2. Traverses a bounded number of descendants after layout, collecting only candidate border/shape nodes (class names containing Border/Shape/Capsule/Aperture or layers with nonzero corner radius).
3. Records each candidate's class, hidden/alpha, bounds, layer class/cornerRadius, and `convertRect:toView:` result into the known overlay parent coordinate space.
4. Uses a single coalesced delayed inspection after the layout hook, with a reentrancy guard; no full tree traversal inside every hook callback.
5. Does not mount or alter any visible UI. It only logs a compact summary and self-disables the hook after a short bounded observation window.
6. Leaves GLOW-3.0 and repository package indexes untouched.

This one combined observation is the gate for selecting the true visible edge. It avoids guessing that the previously seen hidden `ContentBorderView` is the correct outline.
