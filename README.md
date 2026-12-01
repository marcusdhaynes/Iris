# Iris

One platform. Every connection. Privacy by design.

Development release: adaptive Dracula UI and local-only communication workspace. Private network messaging, calls, social publishing and model-based AI detection remain gated off until security validation. No claims of end-to-end encryption are made for this prototype.

Run locally: `python -m http.server 8000` and open `/web/`.

## Zero-provider calling and identities

Connect → Dial opens a device's existing `tel:` or `sms:` handler for a validated telephone number. The device and its existing service determine the actual sender, cost, and whether a call or message succeeds. Iris does not provision telephone numbers or report handoff as a completed call. Identity, Iris aliases and 24-hour Burn aliases are browser-local and are not network-registered or PSTN-routable. Real stores an existing number locally; it does not verify ownership. Internet calling and messaging remain gated. No paid telephone API is used.
