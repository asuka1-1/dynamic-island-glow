# GLOW-3.4 Visible Rainbow Edge Glow

Date: 2027-01-02  
Branch: `glow-3.4-visible-dev`

## Design
- Tracks `_SBSystemApertureContentBorderView`.
- Reads Core Animation presentation geometry at approximately 30 Hz.
- Converts presentation bounds to the candidate parent model layer and validates finite geometry, size agreement, and parent bounds before showing/updating the overlay.
- Inserts a transparent, non-interactive sibling below the native target; native black content is not replaced.
- Rainbow conic gradient, rounded edge mask, outward soft halo, approximately four-second opacity breathing cycle.
- Rebuilds the path only when size changes; updates position each tick.

## Safety and limitations
- No method hooks, global hook gate, native content replacement, or touch interception.
- Missing/ambiguous target or invalid coordinates hide the glow; runtime exceptions trigger cleanup.
- 30 Hz JS-bridge sampling is not a true CADisplayLink callback. It should reduce lag versus 1 Hz polling but is not guaranteed frame-synchronous.
- Expanded-state coordinate behavior is not fully proven. This build fails closed rather than drawing at an untrusted location.
- Device validation is required before production release.
