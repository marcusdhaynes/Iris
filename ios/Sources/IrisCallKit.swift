import CallKit
import AVFoundation
import Foundation

// Reports foreground Iris call state to CallKit. PushKit/server delivery and physical-device
// qualification are still required before claiming reliable background iOS incoming calls.
final class IrisCallKit: NSObject, CXProviderDelegate {
    private let provider: CXProvider
    private let controller = CXCallController()
    private let event: (String, Any) -> Void
    private var current: UUID?
    private var connected = false
    private var incoming = false
    private var pendingAnswer: CXAnswerCallAction?
    init(event: @escaping (String, Any) -> Void) {
        self.event = event
        let config = CXProviderConfiguration()
        config.supportsVideo = false
        config.maximumCallsPerCallGroup = 1
        config.maximumCallGroups = 1
        config.supportedHandleTypes = [.generic, .phoneNumber]
        config.includesCallsInRecents = true
        provider = CXProvider(configuration: config)
        super.init()
        provider.setDelegate(self, queue: .main)
    }
    func update(_ state: [String: Any]) {
        if state["active"] as? Bool != true {
            if let id = current { provider.reportCall(with: id, endedAt: Date(), reason: .remoteEnded) }
            pendingAnswer?.fail(); pendingAnswer = nil
            current = nil; connected = false
            return
        }
        guard let raw = state["id"] as? String, let id = UUID(uuidString: raw) else { return }
        let peer = String((state["peer"] as? String ?? "Iris").prefix(80))
        if current != id {
            guard current == nil else { return }
            current = id
            connected = false
            incoming = state["side"] as? String == "in"
            let handle = CXHandle(type: .generic, value: peer)
            if incoming {
                let update = CXCallUpdate()
                update.remoteHandle = handle
                update.localizedCallerName = peer
                update.supportsHolding = false
                update.supportsGrouping = false
                update.supportsUngrouping = false
                update.supportsDTMF = false
                provider.reportNewIncomingCall(with: id, update: update) { [weak self] error in
                    if error != nil { DispatchQueue.main.async { if self?.current == id { self?.current = nil } } }
                }
            } else {
                let action = CXStartCallAction(call: id, handle: handle)
                controller.request(CXTransaction(action: action)) { [weak self] error in
                    if error != nil { DispatchQueue.main.async { if self?.current == id { self?.current = nil } } }
                }
            }
        }
        if state["connected"] as? Bool == true && !connected {
            connected = true
            if !incoming { provider.reportOutgoingCall(with: id, connectedAt: Date()) }
            pendingAnswer?.fulfill()
            pendingAnswer = nil
        }
    }
    func providerDidReset(_ provider: CXProvider) {
        pendingAnswer?.fail(); pendingAnswer = nil
        current = nil; connected = false
        event("iris-native-end-call", NSNull())
    }
    func provider(_ provider: CXProvider, perform action: CXStartCallAction) {
        guard current == action.callUUID else { action.fail(); return }
        provider.reportOutgoingCall(with: action.callUUID, startedConnectingAt: Date())
        action.fulfill()
    }
    func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
        guard current == action.callUUID else { action.fail(); return }
        if connected { action.fulfill(); return }
        pendingAnswer = action
        event("iris-native-answer", ["id": action.callUUID.uuidString.lowercased()])
    }
    func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
        guard current == action.callUUID else { action.fail(); return }
        event("iris-native-end-call", NSNull())
        action.fulfill()
        pendingAnswer?.fail(); pendingAnswer = nil
        current = nil; connected = false
    }
    func provider(_ provider: CXProvider, perform action: CXSetMutedCallAction) {
        guard current == action.callUUID else { action.fail(); return }
        event("iris-ios-mute", action.isMuted)
        action.fulfill()
    }
    func provider(_ provider: CXProvider, timedOutPerforming action: CXAction) {
        if action is CXAnswerCallAction { pendingAnswer = nil; event("iris-native-end-call", NSNull()) }
    }
    func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) {
        event("iris-native-resume-call", NSNull())
    }
}
