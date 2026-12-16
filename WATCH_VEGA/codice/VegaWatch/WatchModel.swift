import Foundation
import SwiftUI
import WatchConnectivity
import CoreMotion

// Stato mostrato sul Watch. Tutti i campi sono opzionali: nessun dato inventato, senza sorgente si mostra "—" / "n.d."
struct WState: Codable {
    var timerSecs: Int? = nil
    var timerRunning: Bool? = nil
    var distM: Int? = nil
    var distUnit: String? = nil        // "m" | "yd"
    var elev: Double? = nil            // nell'unità angolare scelta nel Setup
    var drift: Double? = nil           // positivo = destra
    var angUnit: String? = nil         // "MIL" | "MOA"
    var windSpeed: Double? = nil
    var windUnit: String? = nil        // "m/s" | "mph"
    var stageLabel: String? = nil      // es. "STAGE 2"
    var live: Bool? = nil
    var cantDeg: Double? = nil         // solo se il Watch e' montato sul fucile o c'e' il Visore
    var stab: Double? = nil
    var shots: [Double]? = nil         // tempi colpo (s)
    var best: Double? = nil
}

final class WatchModel: NSObject, ObservableObject, WCSessionDelegate {
    @Published var state = WState()
    @Published var reachable = false
    @Published var localCant: Double? = nil      // cant misurato dal Watch (provvisorio: asse di gravita', da tarare)
    private let motion = CMMotionManager()
    private var lastCantSent = Date.distantPast

    // cant mostrato: quello misurato dal Watch, altrimenti quello inviato dall'iPhone (Visore)
    var cant: Double? { localCant ?? state.cantDeg }

    override init() {
        super.init()
        startMotion()
        if WCSession.isSupported() {
            let s = WCSession.default
            s.delegate = self
            s.activate()
        }
    }

    private func startMotion() {
        guard motion.isDeviceMotionAvailable else { return }
        motion.deviceMotionUpdateInterval = 0.2
        motion.startDeviceMotionUpdates(to: .main) { [weak self] m, _ in
            guard let self = self, let g = m?.gravity else { return }
            let deg = (atan2(g.x, -g.z) * 180 / Double.pi * 10).rounded() / 10
            self.localCant = deg
            let now = Date()
            if now.timeIntervalSince(self.lastCantSent) >= 0.25,
               WCSession.default.activationState == .activated, WCSession.default.isReachable {
                self.lastCantSent = now
                WCSession.default.sendMessage(["cant": deg], replyHandler: nil, errorHandler: nil)
            }
        }
    }

    // Comandi verso l'iPhone
    func send(_ cmd: String) {
        guard WCSession.default.activationState == .activated, WCSession.default.isReachable else { return }
        WCSession.default.sendMessage(["cmd": cmd], replyHandler: nil, errorHandler: nil)
    }

    private func apply(_ dict: [String: Any]) {
        guard let json = dict["state"] as? String, let data = json.data(using: .utf8),
              let st = try? JSONDecoder().decode(WState.self, from: data) else { return }
        DispatchQueue.main.async { self.state = st }
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        DispatchQueue.main.async { self.reachable = session.isReachable }
        apply(session.receivedApplicationContext)
    }
    func sessionReachabilityDidChange(_ session: WCSession) {
        DispatchQueue.main.async { self.reachable = session.isReachable }
    }
    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) { apply(applicationContext) }
    func session(_ session: WCSession, didReceiveMessage message: [String: Any]) { apply(message) }
}

func fmt(_ v: Double?, _ d: Int = 1) -> String {
    guard let v = v else { return "—" }
    return String(format: "%.\(d)f", v).replacingOccurrences(of: ".", with: ",")
}
func mmss(_ s: Int?) -> String {
    guard let s = s else { return "—:—" }
    return String(format: "%02d:%02d", max(0, s) / 60, max(0, s) % 60)
}
