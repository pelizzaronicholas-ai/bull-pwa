import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = VegaViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

// ───────────────────────── Collegamento Apple Watch ─────────────────────────
import WatchConnectivity
import CoreMotion

// View controller che registra il plugin locale VegaWatch (nessun file extra nel progetto Xcode)
class VegaViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(VegaWatchPlugin())
    }
}

@objc(VegaWatchPlugin)
public class VegaWatchPlugin: CAPPlugin, CAPBridgedPlugin, WCSessionDelegate {
    public let identifier = "VegaWatchPlugin"
    public let jsName = "VegaWatch"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "send", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startPhoneMotion", returnType: CAPPluginReturnPromise),
    ]

    private func statusDict() -> [String: Any] {
        guard WCSession.isSupported() else { return ["supported": false] }
        let s = WCSession.default
        return ["supported": true,
                "paired": s.isPaired,
                "installed": s.isWatchAppInstalled,
                "reachable": s.isReachable,
                "activated": s.activationState == .activated]
    }

    @objc func start(_ call: CAPPluginCall) {
        guard WCSession.isSupported() else { call.resolve(["supported": false]); return }
        let s = WCSession.default
        s.delegate = self
        if s.activationState != .activated { s.activate() }
        call.resolve(statusDict())
    }

    // state: stringa JSON (WState). applicationContext = ultimo stato; sendMessage = consegna immediata se il Watch e' raggiungibile
    @objc func send(_ call: CAPPluginCall) {
        guard WCSession.isSupported(), let state = call.getString("state") else { call.resolve(); return }
        let s = WCSession.default
        guard s.activationState == .activated, s.isPaired, s.isWatchAppInstalled else { call.resolve(statusDict()); return }
        if s.isReachable {
            s.sendMessage(["state": state], replyHandler: nil, errorHandler: nil)
        } else {
            try? s.updateApplicationContext(["state": state])
        }
        call.resolve()
    }

    // IMU interna del telefono (CoreMotion, nessun permesso necessario): cant in gradi, telefono in verticale (+ = inclinato a destra)
    private let motion = CMMotionManager()
    @objc func startPhoneMotion(_ call: CAPPluginCall) {
        guard motion.isDeviceMotionAvailable else { call.resolve(["available": false]); return }
        if !motion.isDeviceMotionActive {
            motion.deviceMotionUpdateInterval = 0.1
            motion.startDeviceMotionUpdates(to: .main) { [weak self] m, _ in
                guard let g = m?.gravity else { return }
                let deg = (atan2(g.x, -g.y) * 180 / Double.pi * 10).rounded() / 10
                self?.notifyListeners("phoneCant", data: ["c": deg])
            }
        }
        call.resolve(["available": true])
    }

    private func pushStatus() { notifyListeners("status", data: statusDict()) }

    public func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) { pushStatus() }
    public func sessionDidBecomeInactive(_ session: WCSession) { pushStatus() }
    public func sessionDidDeactivate(_ session: WCSession) { session.activate() }
    public func sessionReachabilityDidChange(_ session: WCSession) { pushStatus() }
    public func sessionWatchStateDidChange(_ session: WCSession) { pushStatus() }

    public func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        if let cmd = message["cmd"] as? String { notifyListeners("command", data: ["cmd": cmd]) }
        if let c = message["cant"] as? Double { notifyListeners("cant", data: ["c": c]) }
    }
}
