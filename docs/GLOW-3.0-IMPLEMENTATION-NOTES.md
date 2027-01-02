# GLOW-3.0 implementation notes

Status: source draft only. This file is intentionally not listed in repo.json and is not installable from the source yet.

## Intended effect
- Conic rainbow gradient masked to a rounded capsule stroke.
- A white low-opacity CAShapeLayer stroke with a soft shadow beneath the gradient ring.
- Opacity breathing: 1.8 seconds up and 1.8 seconds down (3.6-second full cycle).
- Overlay is a transparent, non-interactive UIView inserted immediately below the unique main SBSystemApertureContainerView.

## Safety gates in the script
- Requires exactly one wide main container under SBFTouchPassThroughView.
- Builds all Core Animation objects while detached.
- Checks gradient color-array readback, conic type, mask class, CGPath readback, and stroke width before mounting.
- Registers whenGone(removeFromSuperview) before insertion.
- Applies both UIView userInteractionEnabled=false and CALayer allowsHitTesting=false.
- Removes the overlay and stops the geometry timer when the tweak switch is turned off.
- Re-syncs frame/path once per second to follow island size changes.

## Known limitations / not yet proven on-device
- GLOW-2.5's CGColor array readback has not yet been supplied; this script has a pre-mount gate for it.
- The visible composition, shadow softness, conic orientation, and touch pass-through have not been visually verified.
- whenGone is a fallback, not a proven substitute for an explicit lifecycle callback.
- A one-second geometry timer adds a small recurring bridge cost.
- This draft must not be added to repo.json or installed until reviewed and the user explicitly authorizes the first visible mount test.
