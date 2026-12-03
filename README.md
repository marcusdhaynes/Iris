# Iris

One platform. Every connection. Privacy by design.

Development release: adaptive Dracula UI and local-only communication workspace. Private network messaging, calls, social publishing and model-based AI detection remain gated off until security validation. No claims of end-to-end encryption are made for this prototype.

Run locally: `python -m http.server 8000` and open `/web/`.

## Zero-provider calling and identities

Connect → Dial opens a device's existing `tel:` or `sms:` handler for a validated telephone number. The device and its existing service determine the actual sender, cost, and whether a call or message succeeds. Iris does not provision telephone numbers or report handoff as a completed call. Identity, Iris aliases and 24-hour Burn aliases are browser-local and are not network-registered or PSTN-routable. Real stores an existing number locally; it does not verify ownership. Direct internet calling and messaging are available through manual offer/answer exchange; no central directory or paid relay is used. No paid telephone API is used.

## Direct internet calling

Open Connect → Iris internet call on two devices. Start a call, share the offer code privately with the other device, accept it there, then paste the answer back on the first device and connect. Both browsers must allow microphone access. The call room supports direct voice and messages. Aliases are unverified labels, not public phone numbers. Default ICE uses public STUN; restrictive networks may prevent a direct connection. The telephone dialer defaults to +1, supports other country codes, and preserves explicit international numbers. A real telephone call still requires a device telephone handler and existing telephone service.

CI runs ten browser viewport tests and ten WebRTC loopback passes with synthetic microphone input and no relay. These do not establish a real PSTN call or cross-network connectivity.

### Call your own linked real number from the browser
Sign into the same Iris account on both devices, link your own real phone number in account settings, then use Connect → Dial → Call real number. Iris calls the other signed-in registered device using WebRTC, not the carrier or native phone application. Keep the receiving web app open. An unlinked number is rejected with guidance; Open phone app is a separate native-carrier action. Public PSTN calling is not provided. The optional relay experiment in v23 did not pass its isolated relay-only test and is not enabled in this release; the known-good direct voice engine is retained.

### Mobile voice transport (v31)
Voice-only calls now offer direct STUN candidates and a best-effort relay via the Open Relay Project's documented public static-auth endpoint (https://www.metered.ca/tools/openrelay/). The public service has no SLA and availability is not guaranteed. Short-lived TURN credentials are derived using its published static-auth convention, not an Iris private key. The relay can observe network metadata but WebRTC media remains encrypted. No subscription or payment is configured. CI validates configuration and local audio using mock signaling; physical mobile networks and public relay allocation need separate verification.

### HTTPS audio fallback (v32)
When an answered call receives no WebRTC audio for 12 seconds, either participant can initiate an authenticated HTTPS fallback. Ephemeral P-256 ECDH keys derive an AES-GCM session key; each 200 ms 12 kHz mono companded audio frame is encrypted and authenticated with the call ID, direction and sequence. The existing Supabase project retains at most five ciphertext frames per participant, deletes them on call end and returns only recent frames. This emergency path has lower fidelity and higher latency than WebRTC and consumes existing database/API quotas; it is not an unlimited calling service. No new paid infrastructure. Standard WebRTC remains preferred.

### Device-first Connect (v34)
Authenticated Connect displays registered devices on the current Somniel account. Call targets the exact selected device UUID without a telephone number or alias picker. Message sends are durable, idempotent, scoped to the two selected devices and authenticated account; messages are TLS-protected, stored server-side (not end-to-end encrypted), displayed for seven days, and marked Delivered when the receiving device syncs. Realtime carries only wake notifications, with bounded polling fallback for missed events. The dialer remains available for existing Iris usernames/numbers. No public cross-account device enumeration or SMS/PSTN service is enabled. Offline devices can receive queued messages when they return; the browser must be open for live calling. Existing Supabase quotas apply.

### Passive voice and fidelity (v35)
Connected calls collapse into a persistent top-bar session with mute, hangup and elapsed time; navigating within Iris does not terminate the call. WebRTC requests 48 kHz capture, Opus 96 kbps maximum average bitrate, in-band FEC, continuous transmission and a supported receiver's 20 ms jitter-buffer target. These are preferences, not guarantees; device/network limits apply. Noise suppression and automatic gain are off by default; echo cancellation remains enabled with its own toggle. Receive gain 0–600× resets at each call, ramps gradually, and uses a peak-limiting output graph for both WebRTC and HTTPS fallback. High gain can be hazardous or distort sound even with limiting. HTTPS fallback has substantially lower quality and higher latency than direct WebRTC.

### Faster voice (v36)
Trickle-enabled calls send SDP immediately, then exchange candidates on a separate, coalesced path with server wake notifications and a bounded polling fallback. The receive jitter buffer requests a 10 ms target where supported. Updated HTTPS fallback peers negotiate 48 kHz, 50 ms frames with a short playback queue; older peers retain 12 kHz, 200 ms framing. Late audio is discarded instead of accumulating delay. The fast fallback consumes more API/database traffic and remains a backup, not a guarantee of real-time performance. No paid services were added. Direct calls are preferred.

### Deadline-aware voice (v37)
Fast fallback exchanges use start-to-start deadlines rather than adding a fixed wait after each network response. Old queued audio is expired locally and the playback backlog threshold is 75ms for the negotiated fast format. ICE and SDP negotiation continue in parallel during HTTPS audio; after two consecutive receive-stat intervals with live RTP, each endpoint can select direct playback without duplicating sound, while still sending fallback frames for the remote endpoint. If direct media stalls, playback returns to the fallback. This keeps a slower compatibility path available without permanently trapping the listener on it. Run `node tests/latency-compare.mjs` for 20 paired scheduling trials with a simulated 40ms RPC round trip; this isolates scheduling delay, not measured phone-to-phone audio latency.

### Immediate encrypted audio push (v38)
WebRTC stays preferred. When fallback is required, a private call-scoped Supabase Realtime Broadcast channel sends each encrypted 50 ms frame immediately. Call membership controls channel access; the existing authenticated key exchange and AES-GCM sequence/direction authentication are unchanged. HTTP remains available for old clients, websocket rejection or congestion. Duplicate and late frames are discarded, socket backlog is bounded, and HTTP polling slows to 150ms only while valid push frames arrive. This path consumes shared Realtime quotas; no paid service is provisioned. The 20 paired scheduling benchmark (`node tests/latency-push-compare.mjs`) simulates equal 20ms one-way network legs; it is not a physical audio-latency test or a real cloud RTT measurement.

### Audio-thread capture and adaptive playout (v39)
Fallback capture assembles 50 ms frames in an AudioWorklet (typically 128-sample render quanta instead of 512-sample ScriptProcessor callbacks). Older browsers retain the bounded ScriptProcessor path. Linear resampling handles device rates above and below 48 kHz. Push playback uses a 4–16 ms adaptive lead, schedules contiguous frames without inserting redundant gaps, and uses a precomputed decode table. Direct WebRTC adjusts its jitter buffer target from 0 to 40 ms based on observed jitter and loss, with hysteresis and browser support checks. The 20-pair latency-pipeline benchmark models capture-tail and scheduled playback under fixed 20 ms network legs; it excludes packet accumulation, real device and codec latency. The network-only 40 ms model cannot be optimized below its imposed propagation floor. The existing 50 ms push cadence is retained to avoid increasing Realtime event rate.
