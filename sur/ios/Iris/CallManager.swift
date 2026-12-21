import Foundation
import CallKit
import PushKit
import AVFoundation

// CallKit + PushKit VoIP skeleton - HONEST LIMITS:
// - VoIP push needs: Apple Developer account ($99/yr), aps-environment
//   entitlement + APNs key/cert on a server that sends voip pushes, and
//   App Store review. None exist yet; registerForVoIPPush() below only
//   obtains a token and logs its presence (never the token value in prod
//   logs beyond length). Until a server sends pushes, incoming calls ring
//   only while the app is alive - same as web.
// - Apple REQUIRES reporting every VoIP push to CallKit immediately;
//   didReceiveIncomingPushWith does that. Failure to report = push revoked.
// - CallKit gives system call UI/audio routing; it does NOT make Iris a
//   carrier dialer and cannot place PSTN calls.
final class CallManager: NSObject, CXProviderDelegate, PKPushRegistryDelegate {
    static let shared = CallManager()
    private let provider: CXProvider
    private let controller = CXCallController()
    private var current: UUID?
    override init() {
        let cfg = CXProviderConfiguration()
        cfg.supportsVideo = true
        cfg.maximumCallsPerCallGroup = 1
        cfg.supportedHandleTypes = [.generic]
        provider = CXProvider(configuration: cfg)
        super.init()
        provider.setDelegate(self, queue: nil)
    }
    func registerForVoIPPush() {
        let reg = PKPushRegistry(queue: .main)
        reg.delegate = self
        reg.desiredPushTypes = [.voIP]
    }
    func pushRegistry(_ r: PKPushRegistry, didUpdate c: PKPushCredentials, for t: PKPushType) {
        // TODO(server): send c.token to Iris push server over authenticated
        // channel. Do not log the token.
        NSLog("Iris VoIP push token registered (%d bytes)", c.token.count)
    }
    func pushRegistry(_ r: PKPushRegistry, didReceiveIncomingPushWith p: PKPushPayload,
        for t: PKPushType, completion: @escaping () -> Void) {
        let who = p.dictionaryPayload["who"] as? String ?? "Iris"
        reportIncoming(who: who, video: p.dictionaryPayload["video"] as? Bool ?? false)
        completion()
    }
    func reportIncoming(who: String, video: Bool) {
        let id = UUID(); current = id
        let update = CXCallUpdate()
        update.remoteHandle = CXHandle(type: .generic, value: who)
        update.hasVideo = video
        provider.reportNewIncomingCall(with: id, update: update) { _ in }
    }
    func outgoingCall(to who: String) {
        let id = UUID(); current = id
        let action = CXStartCallAction(call: id, handle: CXHandle(type: .generic, value: who))
        controller.request(CXTransaction(action: action)) { _ in
            self.provider.reportOutgoingCall(with: id, startedConnectingAt: nil)
            self.provider.reportOutgoingCall(with: id, connectedAt: Date())
        }
    }
    func endCall() {
        guard let id = current else { return }
        controller.request(CXTransaction(action: CXEndCallAction(call: id))) { _ in }
        current = nil
    }
    func setAudioRoute(_ route: String) {
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.playAndRecord, mode: .voiceChat,
            options: [.allowBluetooth, .allowBluetoothA2DP])
        try? s.overrideOutputAudioPort(route == "speaker" ? .speaker : .none)
        // Bluetooth/earpiece selection is system-owned under CallKit; the
        // route picker is the honest control there.
    }
    func providerDidReset(_ p: CXProvider) { current = nil }
    func provider(_ p: CXProvider, didActivate audioSession: AVAudioSession) {}
    func provider(_ p: CXProvider, didDeactivate audioSession: AVAudioSession) {}
}
