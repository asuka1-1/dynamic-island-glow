# GLOW-3.2 Hook safety audit and synchronization decision

Date: 2027-01-02
Base: `glow-3.1-dev`

## Scope

Read-only source audit of JinSB's public script bridge and the GLOW-3.1 survey. No device operation, package publication, hook installation, or production-branch change.

## Verified bridge behavior

Reviewed `jinsb/Script.m` in the public `34306/jinsb` source:

- The script API exposes `hook(className, selector, callback)`.
- `__hook` resolves the SpringBoard class and selector, retains the callback, then calls `rl_hook_generic`.
- The API returns only a boolean success value. It does not expose the generic hook token or a per-hook unregistration function to JavaScript.
- The hook trampoline invokes the JavaScript callback synchronously in the intercepted method path.
- For a void-returning method, the callback must call `orig()` exactly once. Omitting it can suppress the original method; calling it twice can duplicate the original operation.
- The callback receives the target object and original-call closure. This bridge path does not provide a safe asynchronous handoff of the intercepted object and original invocation.
- The tweak context retains hook records. The script-facing API does not document a bounded hook lifetime or a timer-driven unhook operation.

## Risk assessment

### `layoutSubviews`

Not approved for a diagnostic hook at this stage. It may be invoked frequently during ordinary layout and animation. A synchronous JavaScript callback on this path could add work to SpringBoard's layout path. A 20–30 second timer does not bound the hook lifetime because the bridge exposes no matching unhook operation.

### `setBounds:`

Also not approved for a diagnostic hook at this stage. It may fire frequently and can be called from paths unrelated to the Dynamic Island. The selector has an argument and requires exact preservation of that argument when forwarding to `orig(...args)`.

### Hook combination

Do not install both hooks. The extra callback volume would not resolve the lifecycle problem and would make attribution harder.

## Decision

**No GLOW-3.2 device hook probe will be published or installed using the current script-facing API.**

The next implementation investigation must prefer, in order:

1. A native-side observer or synchronization mechanism with an explicit teardown path.
2. A bridge-supported hook API that returns an unhook handle and guarantees callback serialization/lifetime.
3. If neither exists, a low-frequency, tightly bounded read-only sampler as a fallback—not an assumed frame-perfect solution.

No use of `frame()` when transforms may be non-identity. Continue to use verified `bounds` and coordinate conversion, and reject invalid conversions rather than falling back to `frame`.

## Acceptance gates before any device test

- A demonstrable teardown path for every installed observer/hook.
- Original method is forwarded exactly once with unchanged arguments.
- No view or layer mutation in a diagnostic build.
- No unbounded logging or recursive view-tree traversal in callbacks.
- Static syntax and package-integrity checks pass.
- Device installation requires a separate explicit user authorization.

## Current status

- GLOW-3.1 survey remains unchanged.
- GLOW-3.0 production package and `main` remain unchanged.
- This audit document is development-only.
