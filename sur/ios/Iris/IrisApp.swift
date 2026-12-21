import SwiftUI
import WebKit
import AVFoundation
import UserNotifications

// WKWebView container + Iris calling bridges. sur://localhost serves the
// bundled www/ interface (Apple 2.5.2: no downloaded code; SurUpdater
// contentOnly). WebRTC: WKWebView supports getUserMedia/RTCPeerConnection
// (iOS 14.3+) in secure contexts; sur:// is a custom scheme, so media
// capture MUST be device-verified - if WebKit refuses capture on sur://,
// serve via https custom host intercept instead. Media permission delegate
// below grants only after AVFoundation authorization.
// tel:/sms: are HANDOFF to Phone/Messages (user confirms), never carrier
// dialing from Iris. CallKit/PushKit: see CallManager.swift honest limits.
@main struct IrisApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var delegate
    var body: some Scene { WindowGroup { WebView() } }
}
final class AppDelegate: NSObject, UIApplicationDelegate {
    func application(_ app: UIApplication,
        didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        CallManager.shared.registerForVoIPPush()
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { _, _ in }
        return true
    }
    func application(_ app: UIApplication, open url: URL,
        options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        NotificationCenter.default.post(name: .irisDeepLink, object: url); return true
    }
}
extension Notification.Name { static let irisDeepLink = Notification.Name("irisDeepLink") }

struct WebView: UIViewRepresentable {
    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        let handler = SurSchemeHandler()
        weak var webView: WKWebView?
        func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
            guard m.name == "IrisNative", let d = m.body as? [String: Any],
                  let action = d["action"] as? String else { return }
            switch action {
            case "handoff":
                if let u = d["uri"] as? String, let url = URL(string: u),
                   ["tel", "sms", "mailto"].contains(url.scheme ?? "") {
                    UIApplication.shared.open(url) }
            case "notify":
                let content = UNMutableNotificationContent()
                content.title = d["title"] as? String ?? "Iris"
                content.body = d["body"] as? String ?? ""
                UNUserNotificationCenter.current().add(UNNotificationRequest(
                    identifier: "iris-\(d["id"] as? Int ?? 0)", content: content, trigger: nil))
            case "callStarted": CallManager.shared.outgoingCall(to: d["who"] as? String ?? "Iris")
            case "callEnded": CallManager.shared.endCall()
            case "setAudioRoute": CallManager.shared.setAudioRoute(d["route"] as? String ?? "earpiece")
            default: break
            }
        }
        // getUserMedia permission: grant only for our origin + authorized AV.
        func webView(_ v: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
            initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
            decisionHandler: @escaping (WKPermissionDecision) -> Void) {
            guard origin.host == "localhost" else { return decisionHandler(.deny) }
            let need: AVMediaType = type == .camera ? .video : .audio
            switch AVCaptureDevice.authorizationStatus(for: need) {
            case .authorized: decisionHandler(.grant)
            case .notDetermined:
                AVCaptureDevice.requestAccess(for: need) { ok in
                    DispatchQueue.main.async { decisionHandler(ok ? .grant : .deny) } }
            default: decisionHandler(.deny)
            }
        }
        func webView(_ v: WKWebView, decidePolicyFor nav: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if let url = nav.request.url, ["tel", "sms", "mailto"].contains(url.scheme ?? "") {
                UIApplication.shared.open(url); return decisionHandler(.cancel) }
            decisionHandler(.allow)
        }
    }
    func makeCoordinator() -> Coordinator { Coordinator() }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(context.coordinator.handler, forURLScheme: "sur")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: "IrisNative")
        // JS shim matching Android window.IrisNative surface.
        let shim = """
        window.IrisNative={platform:()=>'ios-sur',
        handoff:u=>{webkit.messageHandlers.IrisNative.postMessage({action:'handoff',uri:u});return true},
        notify:(t,b,id)=>webkit.messageHandlers.IrisNative.postMessage({action:'notify',title:t,body:b,id:id}),
        callStarted:w=>webkit.messageHandlers.IrisNative.postMessage({action:'callStarted',who:w}),
        callEnded:()=>webkit.messageHandlers.IrisNative.postMessage({action:'callEnded'}),
        setAudioRoute:r=>webkit.messageHandlers.IrisNative.postMessage({action:'setAudioRoute',route:r})};
        """
        config.userContentController.addUserScript(WKUserScript(
            source: shim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        context.coordinator.webView = view
        view.load(URLRequest(url: URL(string: "sur://localhost/index.html")!))
        return view
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

final class SurSchemeHandler: NSObject, WKURLSchemeHandler {
    private var stopped = Set<ObjectIdentifier>()
    func webView(_ v: WKWebView, start task: WKURLSchemeTask) {
        var path = task.request.url?.path ?? "/index.html"
        if path == "/" { path = "/index.html" }
        if path.hasSuffix("/sw.js") || path.hasSuffix("/native-update.mjs") {
            return deliver(task, Data(), "text/javascript") }
        let rel = String(path.dropFirst())
        if let url = Bundle.main.url(forResource: "www/" + rel, withExtension: nil),
           let data = try? Data(contentsOf: url) {
            return deliver(task, data, mime(rel)) }
        task.didFailWithError(URLError(.fileDoesNotExist))
    }
    func webView(_ v: WKWebView, stop task: WKURLSchemeTask) {
        stopped.insert(ObjectIdentifier(task as AnyObject)) }
    private func deliver(_ task: WKURLSchemeTask, _ data: Data, _ type: String) {
        let resp = URLResponse(url: task.request.url!, mimeType: type,
            expectedContentLength: data.count, textEncodingName: "utf-8")
        task.didReceive(resp); task.didReceive(data); task.didFinish()
    }
    private func mime(_ p: String) -> String {
        if p.hasSuffix(".html") { return "text/html" }
        if p.hasSuffix(".js") || p.hasSuffix(".mjs") { return "text/javascript" }
        if p.hasSuffix(".css") { return "text/css" }
        if p.hasSuffix(".json") || p.hasSuffix(".webmanifest") { return "application/json" }
        if p.hasSuffix(".svg") { return "image/svg+xml" }
        if p.hasSuffix(".png") { return "image/png" }
        return "application/octet-stream"
    }
}
