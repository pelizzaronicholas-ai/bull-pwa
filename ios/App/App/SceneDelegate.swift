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
import MultipeerConnectivity
import CryptoKit

// View controller che registra il plugin locale VegaWatch (nessun file extra nel progetto Xcode)
class VegaViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(VegaWatchPlugin())
        bridge?.registerPluginInstance(VegaSquadPlugin())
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


// ───────────────────────── Squadra (Multipeer, senza internet) ──────────────────────
// I telefoni vicini si trovano per NOME. Chi invita e' gia' "aggiunto" dal suo lato; l'altro deve accettare.
// I nomi in `trusted` (membri gia' aggiunti da entrambi) si riconnettono da soli.
@objc(VegaSquadPlugin)
public class VegaSquadPlugin: CAPPlugin, CAPBridgedPlugin, MCSessionDelegate, MCNearbyServiceAdvertiserDelegate, MCNearbyServiceBrowserDelegate {
    public let identifier = "VegaSquadPlugin"
    public let jsName = "VegaSquad"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "invite", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "respond", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTrusted", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "send", returnType: CAPPluginReturnPromise),
    ]

    private let serviceType = "vega-squad"
    private var myPeer: MCPeerID?
    private var session: MCSession?
    private var advertiser: MCNearbyServiceAdvertiser?
    private var browser: MCNearbyServiceBrowser?
    private var found: [String: MCPeerID] = [:]
    private var pending: [String: (Bool, MCSession?) -> Void] = [:]
    private var trusted: [String: String] = [:]   // nome -> hash del codice di quel membro
    private var myHash = ""

    // --- Riconnessione automatica (r17) ---
    // Prima: dopo una caduta NESSUNO reinvitava (l'invito partiva solo in foundPeer, che non scatta di nuovo se il vicino e' ancora visibile),
    // e tornando in primo piano la ricerca restava ferma. Ora un timer controlla ogni 3 s i membri fidati non collegati e li reinvita.
    private var retryTimer: Timer?
    private var activeObs: NSObjectProtocol?
    private var connecting = Set<String>()
    private var missingSince: [String: Date] = [:]
    private var lastInvite: [String: Date] = [:]
    private var lastRestart = Date()

    // TUTTO lo stato di Squadra si tocca solo sul thread principale: i callback di Multipeer e le chiamate di Capacitor arrivano su code diverse
    // e, con il timer di riconnessione, l'accesso concorrente a found/trusted/pending corrompeva la memoria (crash all'avvio della r17).
    private func onMain(_ f: @escaping () -> Void) { if Thread.isMainThread { f() } else { DispatchQueue.main.async(execute: f) } }
    private func sqLog(_ m: String) { emit("log", ["msg": m]) }

    private func startRetry() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.retryTimer?.invalidate()
            self.retryTimer = Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { [weak self] _ in self?.retryTick() }
            if self.activeObs == nil {
                self.activeObs = NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
                    self?.restartDiscovery("app tornata attiva"); self?.retryTick()
                }
            }
        }
    }
    private func stopRetry() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.retryTimer?.invalidate(); self.retryTimer = nil
            if let o = self.activeObs { NotificationCenter.default.removeObserver(o); self.activeObs = nil }
            self.connecting.removeAll(); self.missingSince.removeAll(); self.lastInvite.removeAll()
        }
    }
    private func restartDiscovery(_ why: String) {
        guard let adv = advertiser, let br = browser else { return }
        adv.stopAdvertisingPeer(); br.stopBrowsingForPeers()
        adv.startAdvertisingPeer(); br.startBrowsingForPeers()
        lastRestart = Date(); sqLog("ricerca riavviata: " + why)
    }
    private func inviteTrusted(_ n: String, _ h: String, _ peer: MCPeerID) {
        guard let br = browser, let s = session else { return }
        if let t = lastInvite[n], Date().timeIntervalSince(t) < 12 { return }   // non tempestare chi non ha ancora accettato
        lastInvite[n] = Date()
        br.invitePeer(peer, to: s, withContext: ctx(to: h), timeout: 15)
        sqLog("invito " + n)
    }
    private func retryTick() {
        guard let s = session, let me = myPeer else { return }
        let now = Date()
        var anyMissing = false
        for (n, h) in trusted {
            if s.connectedPeers.contains(where: { $0.displayName == n }) { missingSince.removeValue(forKey: n); continue }
            anyMissing = true
            if missingSince[n] == nil { missingSince[n] = now }
            if connecting.contains(n) { continue }
            guard let peer = found[n] else { continue }
            // il nome "minore" invita subito; l'altro interviene dopo 8 s se ancora non e' collegato
            if me.displayName < n || now.timeIntervalSince(missingSince[n] ?? now) > 8 { inviteTrusted(n, h, peer) }
        }
        if anyMissing && now.timeIntervalSince(lastRestart) > 20 { restartDiscovery("membro non collegato") }
    }

    // codice di 4 cifre -> hash (mai in chiaro in rete)
    private func hashOf(_ code: String) -> String {
        let d = SHA256.hash(data: Data(("vega-squad:" + code).utf8))
        return d.map { String(format: "%02x", $0) }.joined()
    }
    private func ctx(to: String) -> Data? {
        try? JSONSerialization.data(withJSONObject: ["to": to, "me": myHash])
    }
    private func parseTrusted(_ arr: [Any]?) -> [String: String] {
        var o: [String: String] = [:]
        for case let d as [String: Any] in (arr ?? []) { if let n = d["name"] as? String, let h = d["hash"] as? String { o[n] = h } }
        return o
    }

    private func emit(_ name: String, _ data: [String: Any]) {
        DispatchQueue.main.async { [weak self] in self?.notifyListeners(name, data: data) }
    }

    private func teardown() {
        advertiser?.stopAdvertisingPeer(); browser?.stopBrowsingForPeers(); session?.disconnect()
        advertiser = nil; browser = nil; session = nil; myPeer = nil
        found.removeAll(); pending.removeAll()
        stopRetry()
    }

    @objc func start(_ call: CAPPluginCall) {
        let name = (call.getString("name") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let code = (call.getString("code") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !name.isEmpty, code.count == 4 else { call.reject("nome o codice mancante"); return }
        onMain { [weak self] in self?.startOnMain(name, code, call) }
    }

    private func startOnMain(_ name: String, _ code: String, _ call: CAPPluginCall) {
        teardown()
        myHash = hashOf(code)
        trusted = parseTrusted(call.getArray("trusted"))
        let me = MCPeerID(displayName: String(name.prefix(40)))
        myPeer = me
        let s = MCSession(peer: me, securityIdentity: nil, encryptionPreference: .required)
        s.delegate = self
        session = s
        let adv = MCNearbyServiceAdvertiser(peer: me, discoveryInfo: nil, serviceType: serviceType)
        adv.delegate = self; adv.startAdvertisingPeer(); advertiser = adv
        let br = MCNearbyServiceBrowser(peer: me, serviceType: serviceType)
        br.delegate = self; br.startBrowsingForPeers(); browser = br
        lastRestart = Date(); startRetry()
        call.resolve(["ok": true])
    }

    @objc func stop(_ call: CAPPluginCall) { onMain { [weak self] in self?.teardown(); call.resolve() } }

    @objc func setTrusted(_ call: CAPPluginCall) {
        let t = parseTrusted(call.getArray("trusted"))
        onMain { [weak self] in self?.trusted = t; call.resolve() }
    }

    @objc func invite(_ call: CAPPluginCall) {
        // invito manuale: serve il codice dell'altro telefono (comunicato a voce)
        guard let name = call.getString("name"), let code = call.getString("code"), code.count == 4 else { call.resolve(); return }
        onMain { [weak self] in
            guard let self = self, let peer = self.found[name], let br = self.browser, let s = self.session else { call.resolve(); return }
            let h = self.hashOf(code)
            br.invitePeer(peer, to: s, withContext: self.ctx(to: h), timeout: 30)
            call.resolve(["hash": h])
        }
    }

    @objc func respond(_ call: CAPPluginCall) {
        guard let name = call.getString("name") else { call.resolve(); return }
        let ok = call.getBool("accept") ?? false
        onMain { [weak self] in
            guard let self = self else { call.resolve(); return }
            if let h = self.pending.removeValue(forKey: name) { h(ok, ok ? self.session : nil) }
            call.resolve()
        }
    }

    // json: stringa JSON gia' pronta, inviata a tutti i membri connessi
    @objc func send(_ call: CAPPluginCall) {
        guard let str = call.getString("json"), let d = str.data(using: .utf8) else { call.resolve(); return }
        let unrel = (call.getString("mode") ?? "") == "unreliable"   // posizioni: meno ritardo, un pacchetto perso non blocca i successivi
        onMain { [weak self] in
            if let s = self?.session, !s.connectedPeers.isEmpty { try? s.send(d, toPeers: s.connectedPeers, with: unrel ? .unreliable : .reliable) }
            call.resolve()
        }
    }

    // Browser
    public func browser(_ browser: MCNearbyServiceBrowser, foundPeer peerID: MCPeerID, withDiscoveryInfo info: [String: String]?) {
        let n = peerID.displayName
        onMain { [weak self] in
            guard let self = self else { return }
            self.found[n] = peerID
            self.emit("peerFound", ["name": n])
            // riconnessione automatica dei membri: invita solo il nome "minore" per evitare inviti incrociati
            if let h = self.trusted[n], let me = self.myPeer, me.displayName < n, let s = self.session, !s.connectedPeers.contains(peerID) { self.inviteTrusted(n, h, peerID) }
        }
    }
    public func browser(_ browser: MCNearbyServiceBrowser, lostPeer peerID: MCPeerID) {
        let n = peerID.displayName
        onMain { [weak self] in self?.found.removeValue(forKey: n); self?.emit("peerLost", ["name": n]) }
    }

    // Advertiser
    public func advertiser(_ advertiser: MCNearbyServiceAdvertiser, didReceiveInvitationFromPeer peerID: MCPeerID, withContext context: Data?, invitationHandler: @escaping (Bool, MCSession?) -> Void) {
        let n = peerID.displayName
        onMain { [weak self] in
            guard let self = self else { invitationHandler(false, nil); return }
            // l'invito vale solo se porta l'hash del MIO codice
            guard let c = context, let o = (try? JSONSerialization.jsonObject(with: c)) as? [String: Any],
                  let to = o["to"] as? String, to == self.myHash, let me = o["me"] as? String else { invitationHandler(false, nil); return }
            if self.trusted[n] == me { invitationHandler(true, self.session); return }
            self.pending[n] = invitationHandler
            self.emit("invite", ["name": n, "me": me])
        }
    }

    // Session
    public func session(_ session: MCSession, peer peerID: MCPeerID, didChange state: MCSessionState) {
        let st: String
        switch state {
        case .connected: st = "connected"
        case .connecting: st = "connecting"
        default: st = "notConnected"
        }
        emit("state", ["name": peerID.displayName, "state": st])
        let n = peerID.displayName
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            switch state {
            case .connecting: self.connecting.insert(n)
            case .connected: self.connecting.remove(n); self.missingSince.removeValue(forKey: n)
            default: self.connecting.remove(n); self.lastInvite.removeValue(forKey: n)   // caduta: il prossimo controllo (<= 3 s) reinvita
            }
            self.sqLog(n + ": " + st)
        }
    }
    public func session(_ session: MCSession, didReceive data: Data, fromPeer peerID: MCPeerID) {
        if let str = String(data: data, encoding: .utf8) { emit("data", ["from": peerID.displayName, "json": str]) }
    }
    public func session(_ session: MCSession, didReceive stream: InputStream, withName streamName: String, fromPeer peerID: MCPeerID) {}
    public func session(_ session: MCSession, didStartReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, with progress: Progress) {}
    public func session(_ session: MCSession, didFinishReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, at localURL: URL?, withError error: Error?) {}
}
