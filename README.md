# Iris

One platform. Every connection. Privacy by design.

Development release: adaptive Dracula UI and local-only communication workspace. Private network messaging, calls, social publishing and model-based AI detection remain gated off until security validation. No claims of end-to-end encryption are made for this prototype.

Run locally: `python -m http.server 8000` and open `/web/`.

## Zero-provider calling and identities

Connect → Dial opens a device's existing `tel:` or `sms:` handler for a validated telephone number. The device and its existing service determine the actual sender, cost, and whether a call or message succeeds. Iris does not provision telephone numbers or report handoff as a completed call. Identity, Iris aliases and 24-hour Burn aliases are browser-local and are not network-registered or PSTN-routable. Real stores an existing number locally; it does not verify ownership. Direct internet calling and messaging are available through manual offer/answer exchange; no central directory or paid relay is used. No paid telephone API is used.

## Direct internet calling

Open Connect → Iris internet call on two devices. Start a call, share the offer code privately with the other device, accept it there, then paste the answer back on the first device and connect. Both browsers must allow microphone access. The call room supports direct voice and messages. Aliases are unverified labels, not public phone numbers. Default ICE uses public STUN; restrictive networks may prevent a direct connection. The telephone dialer defaults to +1, supports other country codes, and preserves explicit international numbers. A real telephone call still requires a device telephone handler and existing telephone service.

CI runs ten browser viewport tests and ten WebRTC loopback passes with synthetic microphone input and no relay. These do not establish a real PSTN call or cross-network connectivity.

### Private relay for restrictive networks
Iris uses direct WebRTC by default. In Internet Call → Network, supply your own authorized TURN/TURNS endpoint and credentials to enable direct/relay negotiation. Relay Only is optional. Test Relay checks allocation without requesting the microphone. Settings are kept in memory for the current tab and cleared on sign-out/reload; no relay credentials are stored by Iris. Use a properly authenticated coturn server you control, with public reachability, TLS for restrictive networks, restricted relay ports, quotas and short-lived credentials where possible. Running infrastructure consumes bandwidth; this release does not provision a hosted relay or activate paid services. CI starts an isolated, authenticated coturn process and verifies actual relay candidate selection and two-way voice.
