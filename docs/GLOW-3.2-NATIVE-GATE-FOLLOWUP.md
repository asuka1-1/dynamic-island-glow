# GLOW-3.2 Follow-up: native hook gate lifecycle

Date: 2027-01-02
Branch: `glow-3.2-dev`

This document supplements (and narrows) the earlier hook audit after inspecting `jinsb/Hook.m`.

## New source finding

The native runtime does have a global hook-gate operation:

- `rl_hooks_remove_all()` opens the gate by invoking the dead-man list.
- The dead-man list makes the hook stub slots readable so calls jump to original implementations, and it hides tweak windows.
- `rl_hooks_install_pending()` can rearm pending hooks after the gate has been opened.
- The runtime's dead-man mechanism also reopens the gate if the injecting app stops answering, then can close it again when the app resumes.

This is **global**, not per-hook. It is not exposed as a script-level unhook function by `Script.m`.

## Consequence

The earlier statement that there is no unhook mechanism needs precision:

- There is a native **global gate-open / rearm** mechanism.
- There is no exposed **per-hook removal** handle or script API to remove only the two diagnostic hooks.
- Calling the global gate operation would disable all active hooks and hide tweak windows, affecting unrelated tweaks. It is therefore not an acceptable cleanup mechanism for a Dynamic Island diagnostic probe.

## Updated decision

Do not install `layoutSubviews` or `setBounds:` hooks from the current script API for this probe.

A future native implementation could theoretically own a dedicated observer and teardown it explicitly, but that would require a separate compiled component and a reviewed lifecycle. It is not justified until a lower-risk signal is evaluated.

## Next investigation

Evaluate UIKit/Core Animation observation options that do not require intercepting broad UIView methods:
- whether the identified `_SBSystemApertureContentBorderView` exposes an existing animation/layout state that can be sampled at a modest cadence;
- whether the relevant layer presentation geometry can be read without modifying it;
- whether the view's existing layer animation keys or presentation-layer bounds provide a usable synchronization signal.

All observations must remain read-only. Do not infer that presentation-layer geometry is accessible through JinSB's bridge until selector availability and returned value conversions are verified.

## Unchanged safety gates

- No device hook probe.
- No UI/layer mutation.
- No production branch changes.
- No GLOW-3.0 or GLOW-3.1 package changes.
- Any future device installation requires separate explicit authorization.
