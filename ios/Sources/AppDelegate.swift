import UIKit
import WebKit
import Intents
import CallKit
import AVFoundation

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    private let iris = IrisController()
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = iris
        window.makeKeyAndVisible()
        self.window = window
        if let url = launchOptions?[.url] as? URL { iris.receive(url) }
        return true
    }
    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        iris.receive(url)
    }
    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        guard let intent = userActivity.interaction?.intent as? INStartCallIntent,
              let number = intent.contacts?.first?.personHandle?.value,
              let url = URL(string: "tel:" + number.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed)!) else { return false }
        return iris.receive(url)
    }
}

final class IrisController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private let home = URL(string: "https://marcusdhaynes.github.io/Iris/index.html")!
    private var web: WKWebView!
    private var loaded = false
    private var authReady = false
    private var pendingAuth: [String: Any]?
    private var queuedURL: URL?
    private lazy var calls = IrisCallKit { [weak self] name, detail in self?.dispatch(name, detail: detail) }
    override func loadView() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        let bridge = """
        for(const [name,handler] of [['IrisNativeAuth','auth'],['IrisNativeDefaults','defaults'],['IrisNativeIOSCall','calls']]){
          Object.defineProperty(window,name,{value:Object.freeze({postMessage:message=>window.webkit.messageHandlers[handler].postMessage(String(message))})});
        }
        """
        config.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        for handler in ["auth", "defaults", "calls"] { config.userContentController.add(self, name: handler) }
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.scrollView.showsVerticalScrollIndicator = false
        web.scrollView.showsHorizontalScrollIndicator = false
        view = web
        web.load(URLRequest(url: home))
    }
    private func trusted(_ url: URL?) -> Bool {
        guard let url else { return false }
        return url.scheme == "https" && url.host == home.host && (url.port == nil || url.port == 443) && url.path.hasPrefix("/Iris/") && url.user == nil
    }
    private func address(_ url: URL) -> String? {
        guard let raw = url.absoluteString.split(separator: ":", maxSplits: 1).last,
              let decoded = String(raw).removingPercentEncoding, decoded.count <= 80 else { return nil }
        let clean = decoded.trimmingCharacters(in: .whitespaces)
        // Only a recipient, never a message body or arbitrary navigation.
        if clean.range(of: #"^\+?[0-9 .()\-]{1,40}$"#, options: .regularExpression) != nil { return clean }
        if url.scheme == "im", clean.range(of: #"^[A-Za-z0-9._+\-]+@[A-Za-z0-9.\-]+$"#, options: .regularExpression) != nil { return clean }
        return nil
    }
    @discardableResult func receive(_ url: URL) -> Bool {
        if url.scheme == "com.somniel.iris" && url.host == "auth" && url.path == "/return" {
            let fields = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []
            let nonce = fields.first(where: { $0.name == "nonce" })?.value ?? ""
            let code = fields.first(where: { $0.name == "code" })?.value ?? ""
            let error = fields.contains(where: { $0.name == "error" })
            guard nonce.range(of: #"^[A-Za-z0-9_\-]{32}$"#, options: .regularExpression) != nil,
                  error || (!code.isEmpty && code.count <= 2048) else { return false }
            pendingAuth = ["nonce": nonce, "code": error ? NSNull() as Any : code as Any, "error": error]
            deliverAuth()
            return true
        }
        if url.scheme == "com.somniel.iris", url.host == "quick", url.query == nil, url.fragment == nil {
            let action = String(url.path.dropFirst())
            guard ["call","video","message","photo","clip","voice","chats","missed","settings"].contains(action) || action.range(of: #"^(call|video|message|photo|clip|voice|chats)-slot[1-3]$"#, options: .regularExpression) != nil else { return false }
            guard loaded, viewIfLoaded?.window != nil else { queuedURL = url; return true }
            if web.url?.path == "/Iris/call.html" {
                web.evaluateJavaScript("window.__irisDirectBusy===true") { [weak self] value, _ in
                    guard let self, (value as? Bool) != true else { return }
                    self.queuedURL = url
                    self.web.load(URLRequest(url: self.home))
                }
                return true
            }
            dispatch("iris-widget-action", detail: action)
            return true
        }
        guard ["tel","im"].contains(url.scheme ?? ""), let recipient = address(url) else { return false }
        guard loaded, viewIfLoaded?.window != nil else { queuedURL = url; return true }
        let isCall = url.scheme == "tel"
        let alert = UIAlertController(title: isCall ? "Call " + recipient : "Message " + recipient,
                                      message: "Choose how to connect. Nothing is sent or dialed automatically.", preferredStyle: .alert)
        if !recipient.contains("@") {
            alert.addAction(UIAlertAction(title: isCall ? "Open Iris calling" : "Open Iris conversation", style: .default) { [weak self] _ in
                self?.dispatch(isCall ? "iris-show-dialer" : "iris-system-compose", detail: recipient)
            })
        }
        alert.addAction(UIAlertAction(title: isCall ? "Use cellular phone" : "Use Messages", style: .default) { _ in
            var fallback = URLComponents()
            fallback.scheme = isCall ? "telephony" : "sms"
            fallback.path = recipient
            if let target = fallback.url { UIApplication.shared.open(target) }
        })
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel))
        if presentedViewController == nil { present(alert, animated: true) }
        else { queuedURL = url }
        return true
    }
    func dispatch(_ event: String, detail: Any) {
        guard loaded, trusted(web?.url),
              let data = try? JSONSerialization.data(withJSONObject: [event, detail]),
              let json = String(data: data, encoding: .utf8) else { return }
        web.evaluateJavaScript("((a)=>window.dispatchEvent(new CustomEvent(a[0],{detail:a[1]})))(\(json))", completionHandler: nil)
    }
    private func deliverAuth() {
        guard authReady, let packet = pendingAuth else { return }
        dispatch("iris-native-auth-result", detail: packet)
    }
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { loaded = false; authReady = false }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loaded = trusted(webView.url)
        deliverAuth()
        if let url = queuedURL { queuedURL = nil; DispatchQueue.main.async { _ = self.receive(url) } }
    }
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if loaded, let url = queuedURL { queuedURL = nil; _ = receive(url) }
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = navigationAction.request.url
        if trusted(url) { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        guard navigationAction.navigationType == .linkActivated, let url else { return }
        if ["tel","im"].contains(url.scheme ?? "") { _ = receive(url) }
        else if ["https","sms"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, trusted(message.frameInfo.request.url), let raw = message.body as? String, raw.count <= 8000 else { return }
        if message.name == "defaults", raw == "settings" {
            if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
            return
        }
        guard let data = raw.data(using: .utf8), let packet = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { return }
        if message.name == "calls" { calls.update(packet); return }
        guard message.name == "auth" else { return }
        switch packet["action"] as? String {
        case "ready": authReady = true; deliverAuth()
        case "ack": if pendingAuth?["nonce"] as? String == packet["nonce"] as? String { pendingAuth = nil }
        case "launch":
            if let rawURL = packet["url"] as? String, let url = URL(string: rawURL), trusted(url),
               url.path == "/Iris/native-auth-launch.html", url.query == nil, (url.fragment?.count ?? 0) <= 1000 { UIApplication.shared.open(url) }
        default: break
        }
    }
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(frame.isMainFrame && trusted(frame.request.url) ? .prompt : .deny)
    }
}
