# GLOW-1.6 — Jinsb Bridge Selector and Argument Audit

Status: source-only audit. No device script was created or run. No UIKit object was allocated, attached, or modified.

## Source examined

Official Jinsb repository `34306/jinsb`, tag `2.3.2`:
- `jinsb/Script.m` blob SHA: `8fe2f2ea7fc9628ede3d4411de5c131bf9df76fb`
- `jinsb/Bridge.m` blob SHA: `38a6f8942be781b5afe65458965e7f72d1fba092`
- `jinsb/Bridge.h` blob SHA: `e996e2719919b83721a8a5ad329e861314a399ec`

## Verified bridge behavior

1. Script method dispatch converts a script method name to an Objective-C selector, then asks the target for `methodSignatureForSelector:`.
2. The bridge checks the exact argument count against `NSMethodSignature.numberOfArguments - 2`. A mismatch is rejected before invocation.
3. Object arguments (`@`) are converted from Jinsb proxy objects to Objective-C object references and retained in a temporary keep-alive array for the invocation.
4. Struct arguments (`{`) are flattened by their Objective-C type encoding and filled from a JavaScript numeric array.
5. The struct conversion code does **not** validate that the JS array has exactly the expected number of elements. Missing entries may be converted as zero-like values. Do not use malformed or short struct arrays.

## Implication for sibling insertion

The generic bridge is capable of forwarding a two-object-argument selector **if** the target object actually responds to that selector and its runtime method signature is available. This source audit does not establish that the iOS 27.2 `SBFTouchPassThroughView` instance supports `insertSubview:belowSubview:`, nor does it prove that invoking it there is safe.

The underscore-to-colon resolver checks candidate selectors with `respondsToSelector:`; the script must still handle a missing selector as a hard stop. No fallback to `addSubview:` is permitted.

## Safety decision

- Do not call `insertSubview_belowSubview_` on the device yet.
- Do not create a UIView or CALayer yet.
- Do not mutate the parent view, native container, or existing layers.
- Before any device invocation, a read-only capability check must confirm the exact selector on the selected parent and native container, with one unambiguous main-container match.
- Even a positive selector check proves availability only, not safe visual compositing, touch pass-through, or lifecycle cleanup.

## Next gate

Prepare a narrowly scoped read-only selector-capability probe only after its selector lookup and error handling are reviewed. It must not invoke the insertion method. A separate explicit authorization will still be required before any object creation or attachment.
